import mongoose from "mongoose";

export function installMemoryStores(models) {
    const stores = {};

    const toStr = (v) =>
        v && v._id ? v._id.toString() : v?.toString?.() ?? String(v);

    const matchValue = (docVal, cond) => {
        if (
            cond &&
            typeof cond === "object" &&
            !(cond instanceof mongoose.Types.ObjectId) &&
            !(cond instanceof RegExp)
        ) {
            if ("$gt" in cond || "$gte" in cond || "$lt" in cond || "$lte" in cond) {
                if (docVal == null) return false;
                const value = Object.values(cond).some((bound) => bound instanceof Date) ? new Date(docVal) : docVal;
                return (!("$gt" in cond) || value > cond.$gt) &&
                    (!("$gte" in cond) || value >= cond.$gte) &&
                    (!("$lt" in cond) || value < cond.$lt) &&
                    (!("$lte" in cond) || value <= cond.$lte);
            }
            if ("$nin" in cond) return !cond.$nin.some((value) => matchValue(docVal, value));
            if ("$ne" in cond && cond.$ne === null) return docVal != null;
            if ("$ne" in cond) return Array.isArray(docVal)
                ? docVal.every((value) => toStr(value) !== toStr(cond.$ne))
                : toStr(docVal) !== toStr(cond.$ne);
            if ("$in" in cond) {
                const list = cond.$in.map(toStr);
                return list.includes(toStr(docVal));
            }
        }
        if (Array.isArray(docVal)) return docVal.some((value) => matchValue(value, cond));
        if (cond instanceof RegExp) {
            return cond.test(String(docVal ?? ""));
        }
        if (cond === null) {
            return docVal === null || docVal === undefined;
        }
        return toStr(docVal) === toStr(cond);
    };

    const matches = (doc, query = {}) => {
        for (const [key, cond] of Object.entries(query)) {
            if (key === "$and") {
                if (!cond.every((sub) => matches(doc, sub))) return false;
                continue;
            }
            if (key === "$or") {
                if (!cond.some((sub) => matches(doc, sub))) return false;
                continue;
            }
            if (key === "members.user") {
                const found = (doc.members || []).some((m) =>
                    matchValue(m.user?._id || m.user, cond)
                );
                if (!found) return false;
                continue;
            }
            if (cond && "$elemMatch" in Object(cond)) {
                if (!Array.isArray(doc[key]) || !doc[key].some((item) => matches(item, cond.$elemMatch))) return false;
                continue;
            }
            const value = key.includes(".") ? key.split(".").reduce((entry, field) => entry?.[field], doc) : doc[key];
            if (!matchValue(value, cond)) return false;
        }
        return true;
    };

    for (const [name, { model: ModelClass, defaults }] of Object.entries(
        models
    )) {
        const store = [];
        stores[name] = store;
        const hidden = Object.entries(ModelClass.schema.paths).filter(([, path]) => path.options.select === false).map(([field]) => field);

        const wrapDoc = (raw) => {
            if (!raw) return null;
            const doc = { ...raw };
            doc.save = async () => {
                doc.updatedAt = new Date();
                const idx = store.findIndex(
                    (d) => toStr(d._id) === toStr(doc._id)
                );
                if (idx >= 0) store[idx] = { ...doc };
                return doc;
            };
            return doc;
        };

        const attachPopulate = (doc) => {
            if (!doc) return null;
            const clone = wrapDoc(doc);
            if (name === "tasks") {
                if (clone.project && stores.projects) {
                    const p = stores.projects.find(
                        (x) => toStr(x._id) === toStr(clone.project)
                    );
                    if (p)
                        clone.project = {
                            _id: p._id,
                            name: p.name,
                            status: p.status,
                        };
                }
                if (clone.assignee && stores.users) {
                    const a = stores.users.find(
                        (u) => toStr(u._id) === toStr(clone.assignee)
                    );
                    if (a)
                        clone.assignee = {
                            _id: a._id,
                            name: a.name,
                            email: a.email,
                            avatar: a.avatar,
                        };
                }
            }
            if (name === "workspaces" && stores.users) {
                const ownerObj = stores.users.find(
                    (u) => toStr(u._id) === toStr(clone.owner)
                );
                if (ownerObj) {
                    clone.owner = {
                        _id: ownerObj._id,
                        name: ownerObj.name,
                        email: ownerObj.email,
                        avatar: ownerObj.avatar,
                    };
                }
                clone.members = (clone.members || []).map((m) => {
                    const u = stores.users.find(
                        (x) => toStr(x._id) === toStr(m.user)
                    );
                    return {
                        ...m,
                        user: u
                            ? {
                                  _id: u._id,
                                  name: u.name,
                                  email: u.email,
                                  avatar: u.avatar,
                              }
                            : m.user,
                    };
                });
            }
            if (name === "activities" && stores.users) {
                const u = stores.users.find(
                    (x) => toStr(x._id) === toStr(clone.user)
                );
                if (u) {
                    clone.user = { _id: u._id, name: u.name, avatar: u.avatar };
                }
            }
            return clone;
        };

        const makeQuery = (resultPromise, isArray = false) => {
            let sortSpec = null;
            let limitNum = null;
            let skipNum = 0;
            let doPopulate = false;
            let selectSpec = null;

            const q = {
                select(spec) {
                    selectSpec = spec;
                    return q;
                },
                populate() {
                    doPopulate = true;
                    return q;
                },
                sort(spec) {
                    sortSpec = spec;
                    return q;
                },
                skip(n) {
                    skipNum = n;
                    return q;
                },
                limit(n) {
                    limitNum = n;
                    return q;
                },
                then(resolve, reject) {
                    resultPromise.then((res) => {
                        if (!res) return resolve(res);
                        let out = isArray
                            ? res.map((d) =>
                                  doPopulate ? attachPopulate(d) : wrapDoc(d)
                              )
                            : doPopulate
                              ? attachPopulate(res)
                              : wrapDoc(res);
                        if (isArray && sortSpec) {
                            const entries = Object.entries(sortSpec);
                            out.sort((a, b) => {
                                for (const [k, dir] of entries) {
                                    const av =
                                        a[k] instanceof Date
                                            ? a[k].getTime()
                                            : a[k];
                                    const bv =
                                        b[k] instanceof Date
                                            ? b[k].getTime()
                                            : b[k];
                                    if (av < bv) return -1 * dir;
                                    if (av > bv) return 1 * dir;
                                }
                                return 0;
                            });
                        }
                        if (isArray) out = out.slice(skipNum, limitNum === null ? undefined : skipNum + limitNum);
                        for (const entry of isArray ? out : [out]) {
                            const selected = (selectSpec ?? "").split(" ");
                            for (const field of hidden) {
                                if (!selected.includes(`+${field}`)) delete entry[field];
                            }
                            for (const field of selectSpec?.split(" ") ?? []) {
                                if (field.startsWith("-")) delete entry[field.slice(1)];
                            }
                        }
                        resolve(out);
                    }, reject);
                },
            };
            return q;
        };

        ModelClass.create = async (data) => {
            const now = new Date();
            const doc = {
                _id: new mongoose.Types.ObjectId(),
                ...defaults(data),
                ...data,
                createdAt: data.createdAt || now,
                updatedAt: data.updatedAt || now,
            };
            store.push(doc);
            return wrapDoc(doc);
        };

        ModelClass.find = (query = {}) =>
            makeQuery(
                Promise.resolve(store.filter((d) => matches(d, query))),
                true
            );

        ModelClass.findOne = (query = {}) =>
            makeQuery(
                Promise.resolve(store.find((d) => matches(d, query)) || null),
                false
            );

        ModelClass.findById = (id) =>
            makeQuery(
                Promise.resolve(
                    store.find((d) => toStr(d._id) === toStr(id)) || null
                ),
                false
            );

        ModelClass.findOneAndUpdate = (query, updates) => {
            const idx = store.findIndex((d) => matches(d, query));
            if (idx === -1) return makeQuery(Promise.resolve(null), false);
            store[idx] = { ...store[idx], ...updates, updatedAt: new Date() };
            return makeQuery(Promise.resolve(store[idx]), false);
        };

        ModelClass.findOneAndDelete = (query) => {
            const idx = store.findIndex((d) => matches(d, query));
            if (idx === -1) return makeQuery(Promise.resolve(null), false);
            const [removed] = store.splice(idx, 1);
            return makeQuery(Promise.resolve(removed), false);
        };

        ModelClass.updateOne = async (query, updates, { upsert = false } = {}) => {
            const doc = store.find((entry) => matches(entry, query));
            if (!doc && upsert) await ModelClass.create({ ...query, ...updates.$setOnInsert });
            if (doc && updates.$set) Object.assign(doc, updates.$set);
            return { matchedCount: doc ? 1 : 0, upsertedCount: !doc && upsert ? 1 : 0 };
        };

        ModelClass.deleteMany = async (query) => {
            let deleted = 0;
            for (let i = store.length - 1; i >= 0; i--) {
                if (matches(store[i], query)) {
                    store.splice(i, 1);
                    deleted += 1;
                }
            }
            return { deletedCount: deleted };
        };

        ModelClass.updateMany = async (query, update) => {
            for (const doc of store) {
                if (!matches(doc, query)) continue;
                if (update.$set) Object.assign(doc, update.$set);
                for (const [field, value] of Object.entries(update.$pull ?? {})) {
                    if (Array.isArray(doc[field])) doc[field] = doc[field].filter((entry) => !matchValue(entry, value));
                }
                if (update.$addToSet) {
                    for (const [field, val] of Object.entries(
                        update.$addToSet
                    )) {
                        doc[field] = doc[field] || [];
                        if (!doc[field].some((x) => toStr(x) === toStr(val))) {
                            doc[field].push(val);
                        }
                    }
                }
            }
            return { acknowledged: true };
        };

        ModelClass.distinct = async (field, query) => [...new Map(store.filter((entry) => matches(entry, query))
            .filter((entry) => entry[field] != null).map((entry) => [toStr(entry[field]), entry[field]])).values()];

        ModelClass.countDocuments = async (query) =>
            store.filter((d) => matches(d, query)).length;
    }

    return {
        resetAll() {
            for (const store of Object.values(stores)) {
                store.length = 0;
            }
        },
    };
}

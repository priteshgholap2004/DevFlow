import { developerPage } from "./developerProject.js";
import { githubId, repositoryName } from "./githubProvider.js";
import { httpError } from "./httpError.js";

export const githubPageSize = 100;
const maxPages = 20;

export function parseGitHubPage(value) {
    const page = developerPage(value);
    if (page > maxPages) throw httpError(400, "GitHub listings support up to 20 pages.");
    return page;
}

export function parseGitHubId(value, label) {
    const id = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : value;
    if (!githubId(id)) throw httpError(400, `Invalid GitHub ${label}.`);
    return id;
}

export function readRepositoryPage(provider, token, installationId, page) {
    return provider.get(`/user/installations/${installationId}/repositories`, token, { per_page: githubPageSize, page });
}

export function validRepository(item) {
    return githubId(item?.id) && repositoryName(item.full_name) && ![".", ".."].includes(item.full_name.split("/")[1]);
}

export function githubBase(repo) {
    return `https://github.com/${repo.full_name}`;
}

export function repositoryDetails(repo) {
    return { id: repo.id, name: repo.full_name, url: githubBase(repo), private: Boolean(repo.private) };
}

export async function resolveLinkedRepository(provider, token, link, preferredPage = link.repositoryPage ?? 1) {
    const first = await readRepositoryPage(provider, token, link.installationId, preferredPage);
    const match = first.repositories?.find((repo) => repo.id === link.repositoryId);
    if (validRepository(match)) return match;
    const pages = Math.min(maxPages, Math.ceil((first.total_count ?? 0) / githubPageSize));
    for (let page = 1; page <= pages; page++) {
        if (page === preferredPage) continue;
        const { repositories } = await readRepositoryPage(provider, token, link.installationId, page);
        const repository = repositories?.find((repo) => repo.id === link.repositoryId);
        if (validRepository(repository)) return repository;
    }
    throw httpError(403, "Your GitHub account cannot access the linked repository.");
}

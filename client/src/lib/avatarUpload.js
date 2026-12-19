export async function encodeAvatar(file) {
    if (!file || !["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
        throw new Error("Select a PNG, JPEG, or WebP image up to 5 MB.");
    }
    const bitmap = await createImageBitmap(file);
    try {
        const canvas = document.createElement("canvas");
        const size = Math.min(bitmap.width, bitmap.height);
        canvas.width = 192;
        canvas.height = 192;
        canvas.getContext("2d").drawImage(bitmap, (bitmap.width - size) / 2, (bitmap.height - size) / 2, size, size, 0, 0, 192, 192);
        return canvas.toDataURL("image/png").split(",")[1];
    } finally {
        bitmap.close();
    }
}

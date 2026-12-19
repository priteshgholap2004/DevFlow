import Markdown from "react-markdown";

function safeLink(value) {
    if (!/^https?:\/\//i.test(value)) return undefined;
    try {
        const url = new URL(value);
        return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password ? url.href : undefined;
    } catch {
        return undefined;
    }
}

const components = {
    a: ({ href, children }) => href ? <a href={href} target="_blank" rel="noopener noreferrer">{children}</a> : <span>{children}</span>,
};

export default function MarkdownPreview({ children }) {
    return <div className="min-w-0 space-y-3 break-words text-sm leading-6 [&_a]:font-medium [&_a]:text-primary [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-3 [&_h1]:text-xl [&_h2]:text-lg [&_h3]:text-base [&_h1]:font-semibold [&_h2]:font-semibold [&_h3]:font-semibold [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-elevated [&_pre]:p-3 [&_code]:font-mono">
        <Markdown skipHtml disallowedElements={["img"]} urlTransform={safeLink} components={components}>{children}</Markdown>
    </div>;
}

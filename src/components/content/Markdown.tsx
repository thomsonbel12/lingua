import ReactMarkdown from "react-markdown";

/** Render Markdown an toàn: không HTML thô; react-markdown tự chặn giao thức nguy hiểm (javascript:…). */
export function Markdown({ source }: { source: string }) {
  return (
    <div className="prose">
      <ReactMarkdown
        skipHtml
        components={{
          a: ({ href, children }) => {
            const external = !!href && /^https?:\/\//i.test(href);
            return external ? (
              <a href={href} rel="nofollow noopener noreferrer" target="_blank">{children}</a>
            ) : (
              <a href={href}>{children}</a>
            );
          },
        }}
      >
        {source}
      </ReactMarkdown>
    </div>
  );
}

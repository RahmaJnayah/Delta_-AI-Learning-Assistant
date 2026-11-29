
import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { dracula } from "react-syntax-highlighter/dist/esm/styles/prism";

const MarkdownRenderer = ({ content = "" }) => {
  return (
    <div className="prose prose-sm max-w-none break-words text-ink-700">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ node, ...props }) => (
            <h1 className="mb-4 mt-6 text-2xl font-bold text-ink-900" {...props} />
          ),

          h2: ({ node, ...props }) => (
            <h2 className="mb-3 mt-5 text-xl font-bold text-ink-900" {...props} />
          ),

          h3: ({ node, ...props }) => (
            <h3 className="mb-2 mt-4 text-lg font-semibold text-ink-900" {...props} />
          ),

          h4: ({ node, ...props }) => (
            <h4 className="mb-2 mt-3 text-base font-semibold text-ink-900" {...props} />
          ),

          p: ({ node, ...props }) => (
            <p className="mb-3 leading-7 text-ink-700" {...props} />
          ),

          a: ({ node, ...props }) => (
            <a
              className="font-medium text-pen-600 underline hover:text-pen-700"
              target="_blank"
              rel="noopener noreferrer"
              {...props}
            />
          ),

          ul: ({ node, ...props }) => (
            <ul className="mb-4 list-disc space-y-1 pl-6" {...props} />
          ),

          ol: ({ node, ...props }) => (
            <ol className="mb-4 list-decimal space-y-1 pl-6" {...props} />
          ),

          li: ({ node, ...props }) => (
            <li className="pl-1 leading-7" {...props} />
          ),

          strong: ({ node, ...props }) => (
            <strong className="font-bold text-ink-900" {...props} />
          ),

          em: ({ node, ...props }) => (
            <em className="italic text-ink-600" {...props} />
          ),

          blockquote: ({ node, ...props }) => (
            <blockquote
              className="my-4 border-l-4 border-marker bg-marker-soft/60 py-2 pl-4 italic text-ink-600"
              {...props}
            />
          ),

          code: ({ node, inline, className, children, ...props }) => {
            const match = /language-(\w+)/.exec(className || "");

            return !inline && match ? (
              <SyntaxHighlighter
                style={dracula}
                language={match[1]}
                PreTag="div"
                className="my-4 rounded-lg"
                {...props}
              >
                {String(children).replace(/\n$/, "")}
              </SyntaxHighlighter>
            ) : (
              <code
                className="rounded-md bg-ink-50 px-1.5 py-0.5 font-mono text-[0.85em] text-pen-700"
                {...props}
              >
                {children}
              </code>
            );
          },

          pre: ({ node, ...props }) => (
            <pre className="my-4 overflow-x-auto rounded-lg" {...props} />
          ),

          table: ({ node, ...props }) => (
            <div className="my-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm" {...props} />
            </div>
          ),

          th: ({ node, ...props }) => (
            <th className="border border-ink-200 bg-ink-50 px-3 py-2 font-semibold" {...props} />
          ),

          td: ({ node, ...props }) => (
            <td className="border border-ink-200 px-3 py-2" {...props} />
          ),

          hr: ({ node, ...props }) => (
            <hr className="my-5 border-ink-100" {...props} />
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};

export default MarkdownRenderer;

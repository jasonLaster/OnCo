import "./blog.css";
import { BLOG_POSTS, formatBlogDate } from "./blogData";

export function BlogPage() {
  return (
    <div className="shell blog-page">
      <section className="intro">
        <div className="kicker">Writing</div>
        <h1>Blog</h1>
        <p>
          Evidence reviews and other writing from OnCo and the sites around it. Every figure in a piece links back to
          the study it comes from.
        </p>
      </section>
      <ol className="blog-list">
        {BLOG_POSTS.map(post => (
          <li key={post.slug}>
            <a
              className="blog-post"
              href={post.href}
              {...(post.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            >
              <div className="blog-meta">
                <span>{post.kind}</span>
                <span aria-hidden="true">·</span>
                <span>{post.source}</span>
                <span aria-hidden="true">·</span>
                <time dateTime={post.date}>{formatBlogDate(post.date)}</time>
              </div>
              <h2>{post.title}</h2>
              <p>{post.summary}</p>
            </a>
          </li>
        ))}
      </ol>
    </div>
  );
}

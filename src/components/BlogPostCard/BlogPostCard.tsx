import { type JSX, type ComponentProps, splitProps } from 'solid-js';
import type { CollectionEntry } from 'astro:content';
import styles from './styles.module.scss';
import { getBlogPostLink } from 'utils/blog';

export interface BlogPostCardProps extends ComponentProps<'section'> {
  post: CollectionEntry<'blog-posts'>;
}

export function BlogPostCard(props: BlogPostCardProps): JSX.Element {
  const [local, otherProps] = splitProps(props, [
    'classList',
    'children',
    'post',
  ]);

  const classList = () => ({
    [styles.card]: true,
    ...local.classList,
  });

  const createdAtDate = () => local.post.data.createdAt.split('T')[0];

  return (
    <a classList={{ [styles.link]: true }} href={getBlogPostLink(local.post)}>
      <section classList={classList()} {...otherProps}>
        <h2 class={styles.heading}>{local.post.data.title}</h2>
        {/* Meta is supplementary; keep the accessible name = title (visible). */}
        <div class={styles.infoRow} aria-hidden="true">
          <time dateTime={local.post.data.createdAt}>{createdAtDate()}</time>
          {' - '}
          <span>{local.post.data.author}</span>
        </div>
      </section>
    </a>
  );
}

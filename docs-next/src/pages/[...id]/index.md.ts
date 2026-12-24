// Plain Markdown for every module at <module URL>/index.md, used by "Copy as Markdown".
import type { APIRoute } from 'astro';
import { getCollection, type CollectionEntry } from 'astro:content';

export const getStaticPaths = async () =>
  (await getCollection('docs')).map((doc) => ({ params: { id: doc.id }, props: { doc } }));

export const GET: APIRoute<{ doc: CollectionEntry<'docs'> }> = ({ props: { doc } }) =>
  new Response(`# ${doc.data.title}\n\n${doc.body ?? ''}`, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });

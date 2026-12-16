import remarkGfm from 'remark-gfm';
import rehypeSlug from 'rehype-slug';

// Only the parts of the rehype tree used here, including MDX's JSX extensions.
type Node = {
  type: string;
  name?: string;
  tagName?: string;
  attributes?: { type: string; name: string; value: string }[];
  properties?: Record<string, string>;
  children?: Node[];
};

function numbered(node: Node, number: number): Node {
  const attribute = { type: 'mdxJsxAttribute', name: 'number', value: String(number) };
  return { ...node, attributes: [...(node.attributes ?? []), attribute] };
}

// Number and place notes before rendering. Their text stays in the static HTML,
// outside of the paragraph, and independent of React hydration/render order.
export function getInkOptions(noteOffset = 0) {
  function inkBlocks() {
    return (root: Node) => {
      let number = noteOffset;
      const sources = new Map<string, Node>();
      const top = root.children?.some((node) => node.tagName === 'h1') ? 'h1' : 'h2';

      function annotate(node: Node, notes: Node[]): Node {
        if (node.name === 'Note' || node.name === 'Marginnote') {
          const note = numbered(node, ++number);
          notes.push({ ...note, name: 'InkNote' });
          return { ...note, name: 'InkMarker', children: [] };
        }
        if (node.name === 'Reference') {
          const id = node.attributes?.find((attribute) => attribute.name === 'id')?.value;
          if (id) {
            const ref = sources.get(id) ?? numbered(node, sources.size + 1);
            sources.set(id, ref);
            return ref;
          }
        }
        node.children = node.children?.map((child) => annotate(child, notes));
        return node;
      }

      root.children = root.children?.map((node) => {
        if (node.type === 'text') return node;
        if (node.name === 'References') {
          node.children = Array.from(sources.values(), (ref) => ({ ...ref, name: 'InkSource' }));
          return node;
        }
        if (['h1', 'h2', 'h3'].includes(node.tagName ?? '')) {
          node.tagName = node.tagName === top ? 'h2' : 'h3';
          return node;
        }
        const notes: Node[] = [];
        const body = annotate(node, notes);
        return {
          type: 'element',
          tagName: 'div',
          properties: { className: 'group' },
          children: [body, ...notes],
        };
      });
    };
  }
  return { remarkPlugins: [remarkGfm], rehypePlugins: [rehypeSlug, inkBlocks] };
}

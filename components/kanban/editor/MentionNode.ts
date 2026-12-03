import { Node, mergeAttributes } from "@tiptap/core";

export interface MentionAttributes {
  id: string;
  handle: string;
  label: string;
}

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    mentionNode: {
      insertMention: (attrs: MentionAttributes) => ReturnType;
    };
  }
}

export const MentionNode = Node.create({
  name: "mention",
  group: "inline",
  inline: true,
  selectable: false,
  atom: true,

  addAttributes() {
    return {
      id: { default: "" },
      handle: { default: "" },
      label: { default: "" },
    };
  },

  parseHTML() {
    return [{ tag: 'span[data-type="mention"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    const handle = String(HTMLAttributes.handle || HTMLAttributes.label || "");
    return [
      "span",
      mergeAttributes(
        {
          "data-type": "mention",
          class:
            "inline-flex items-center rounded-[4px] bg-[var(--accent-cobalt)]/12 px-1 py-0.5 font-medium text-[var(--accent-cobalt)]",
        },
        HTMLAttributes
      ),
      `@${handle}`,
    ];
  },

  renderText({ node }) {
    return `@${node.attrs.handle || node.attrs.label || ""}`;
  },

  addCommands() {
    return {
      insertMention:
        (attrs) =>
        ({ chain }) => {
          return chain()
            .insertContent([
              { type: this.name, attrs },
              { type: "text", text: " " },
            ])
            .run();
        },
    };
  },
});

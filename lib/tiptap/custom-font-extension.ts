import { Mark, mergeAttributes } from '@tiptap/core';
import { toRegisterId } from '@/lib/constants/script-fonts';

/**
 * Text set in the language's script font. `register` optionally names one of the language's
 * script font registers (Language.scriptFonts); without it the run uses the main font.
 */
export const CustomFont = Mark.create({
    name: 'customFont',
    exitable: true,

    addOptions() {
        return {
            HTMLAttributes: {
                class: 'font-custom-script',
            },
        };
    },

    addAttributes() {
        return {
            register: {
                default: null,
                parseHTML: (element) => toRegisterId(element.getAttribute('data-script-font')),
                renderHTML: (attributes) => {
                    const register = toRegisterId(attributes.register);
                    return register ? { 'data-script-font': register } : {};
                },
            },
        };
    },

    parseHTML() {
        return [
            {
                tag: 'span[class="font-custom-script"]',
            },
        ];
    },

    renderHTML({ HTMLAttributes }) {
        return ['span', mergeAttributes(this.options.HTMLAttributes, HTMLAttributes), 0];
    },
});

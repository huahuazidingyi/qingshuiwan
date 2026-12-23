import type { Plugin } from 'postcss';

const LARGE_TEXT_SELECTOR = '.qsw-large-text';
const LARGE_TEXT_SCALE = 1.2;
const SCALABLE_FONT_SIZE = /^calc\(([\d.]+)rpx \* var\(--qsw-text-scale, 1\)\)$/;

// Emit concrete WXSS sizes instead of relying on calc() with an inherited variable.
export const miniProgramTextSizes: Plugin = {
  postcssPlugin: 'qsw-mini-program-text-sizes',
  Once(root) {
    root.walkDecls('font-size', (declaration) => {
      const match = SCALABLE_FONT_SIZE.exec(declaration.value);
      const rule = declaration.parent;
      if (!match || rule?.type !== 'rule') return;

      const baseSize = Number(match[1]);
      declaration.value = `${baseSize}rpx`;
      // The page element is outside the reactive wrapper, which sets its own base size.
      const selectors = rule.selectors.filter((selector) => selector !== 'page');
      if (!selectors.length) return;

      const largeRule = rule.clone({
        selector: selectors.map((selector) => `${LARGE_TEXT_SELECTOR} ${selector}`).join(', '),
        nodes: [],
      });
      const largeSize = Number((baseSize * LARGE_TEXT_SCALE).toFixed(2));
      largeRule.append(declaration.clone({ value: `${largeSize}rpx` }));
      rule.after(largeRule);
    });
  },
};

import tailwindcss from "@tailwindcss/postcss";

/**
 * Makes Tailwind v4 output safe to use inside the widget's shadow DOM.
 *
 * 1. Tailwind v4 (and tw-animate-css) register their internal variables
 *    (--tw-shadow, --tw-ring-shadow, --tw-enter-opacity, ...) with `@property`
 *    to give them initial values. Browsers ignore `@property` inside shadow
 *    roots, so those variables stay undefined and shadows/rings/animations
 *    silently break. We re-declare every initial value in the lowest-priority
 *    `properties` layer so utilities still override them.
 *
 * 2. `rem` is relative to the *host page's* <html> font size, which we don't
 *    control (e.g. sites using `html { font-size: 62.5% }`). Converting to px
 *    keeps the widget pixel-identical to the Sayback site everywhere.
 */
function shadowDomCompat() {
  return {
    postcssPlugin: "shadow-dom-compat",
    OnceExit(root, { AtRule, Rule }) {
      const initialValues = [];
      root.walkAtRules("property", (atRule) => {
        atRule.walkDecls("initial-value", (decl) => {
          initialValues.push([atRule.params.trim(), decl.value]);
        });
      });

      if (initialValues.length) {
        const rule = new Rule({ selector: ":host, *, ::before, ::after, ::backdrop" });
        for (const [prop, value] of initialValues) rule.append({ prop, value });
        const layer = new AtRule({ name: "layer", params: "properties" });
        layer.append(rule);
        root.append(layer);
      }

      root.walkDecls((decl) => {
        if (decl.value.includes("rem")) {
          decl.value = decl.value.replace(
            /(-?\d*\.?\d+)rem\b/g,
            (_, n) => `${parseFloat((parseFloat(n) * 16).toFixed(4))}px`,
          );
        }
      });
    },
  };
}
shadowDomCompat.postcss = true;

export default {
  plugins: [tailwindcss(), shadowDomCompat()],
};

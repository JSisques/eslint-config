import type { Linter } from 'eslint';

import { readContexts } from '../contexts.js';
import type { IResolvedDddOptions } from '../options.js';

const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * View models of another context are imported type-only (DDD-25), checked by
 * `@typescript-eslint/no-restricted-imports` with `allowTypeImports`. One block per (context,
 * target) pair; the regex matches relative paths and aliases alike (`.../qr/domain/view-models/`).
 */
export function typeOnlyViewModels(options: IResolvedDddOptions): Linter.Config[] {
  // A library has no contexts, so there is nothing to adapt to.
  if (options.layout === 'library') return [];
  const contexts = readContexts(options.root);
  return contexts.flatMap((context) =>
    contexts
      .filter((target) => target !== context)
      .map((target) => ({
        name: `@jsisques/ddd/type-only-view-models/${context}/${target}`,
        files: [`src/contexts/${context}/infrastructure/contexts/${target}/**/*.{ts,tsx,mts,cts}`],
        rules: {
          '@typescript-eslint/no-restricted-imports': [
            options.severity,
            {
              patterns: [
                {
                  regex: `(^|/)${escape(target)}/domain/view-models(/|$)`,
                  allowTypeImports: true,
                  message: `DDD-25: import ${target} view models with \`import type\`; translate them into your own view model.`,
                },
              ],
            },
          ],
        },
      })),
  );
}

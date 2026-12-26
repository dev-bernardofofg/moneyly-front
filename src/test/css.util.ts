import { readFileSync } from 'node:fs';
import tailwindcss from '@tailwindcss/postcss';
import postcss from 'postcss';
import type { ICompiledRule } from '@/types/app.type';

// Compila com o plugin do projeto: o que vale é a cascata que sai, não o texto do globals.css.
export const compileCss = async (file: string) => {
  const compiler = postcss([tailwindcss({ optimize: { minify: false } })]);
  const output = await compiler.process(readFileSync(file, 'utf8'), { from: file });
  const rules: ICompiledRule[] = [];

  postcss.parse(output.css).walkRules((rule) => {
    const declarations: ICompiledRule['declarations'] = {};
    for (const node of rule.nodes) {
      if (node.type === 'decl') declarations[node.prop] = node.value;
    }

    const atRules: string[] = [];
    for (let parent = rule.parent; parent && parent.type === 'atrule';) {
      const atRule = parent as postcss.AtRule;
      atRules.unshift(`@${atRule.name} ${atRule.params}`);
      parent = atRule.parent;
    }

    rules.push({ selector: rule.selector, atRules, declarations });
  });

  return rules;
};

// Cada classe vira um div dentro do anterior; devolve o mais interno.
export const nest = (...classNames: string[]) => {
  let element = document.createElement('div');
  for (const className of classNames) {
    const child = document.createElement('div');
    child.className = className;
    element.append(child);
    element = child;
  }
  return element;
};

// O jsdom não avalia @media nem @layer: casa o seletor, e o teste confere os at-rules à parte.
export const matching = (rules: ICompiledRule[], element: Element, property: string) =>
  rules.filter(
    (rule) =>
      /glass|bg-highlight/.test(rule.selector) &&
      property in rule.declarations &&
      element.matches(rule.selector)
  );

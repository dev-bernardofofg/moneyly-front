import { FlatCompat } from '@eslint/eslintrc';
import { builtinRules } from 'eslint/use-at-your-own-risk';
import { dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const RAW_DATE_RULE = {
  selector: "NewExpression[callee.name='Date']",
  message: 'Usar a lib de data do repo em vez de new Date.',
};

const STYLE_RULES = [
  {
    selector: 'SpreadElement > ConditionalExpression, SpreadElement > LogicalExpression',
    message: 'Não usar spread/rest com ternário: crie o objeto e atribua com if.',
  },
  { selector: "LogicalExpression[operator='??']", message: 'Usar if em vez de ??.' },
  {
    selector: 'Property > AwaitExpression',
    message: 'Não usar await direto dentro de objeto: resolva antes em uma variável.',
  },
  RAW_DATE_RULE,
];

const BLOCKING_RULES = [
  {
    selector: 'CallExpression[callee.property.name=/^toLocale(Date|Time)String$/]',
    message: 'Muda conforme o fuso da máquina: use o helper de data com fuso do repo.',
  },
  {
    selector:
      "JSXAttribute[name.name='key'] > JSXExpressionContainer > Identifier[name=/^(i|idx|index)$/]",
    message: 'Não usar o índice como key: use o id do dado.',
  },
];

// Uma regra só aceita uma severidade: esta cópia da no-restricted-syntax bloqueia (error) sem
// promover o backlog da original, que segue em 'warn'.
const BLOCKING_PLUGIN = {
  rules: { 'no-restricted-syntax': builtinRules.get('no-restricted-syntax') },
};

const TYPE_LOCATION_RULES = [
  {
    selector: 'TSInterfaceDeclaration, TSTypeAliasDeclaration',
    message: 'Interface/type deve ficar em um arquivo *.interface.ts (ou pasta types/).',
  },
  { selector: 'TSTypeLiteral', message: 'Não usar interface anônima: crie uma interface nomeada.' },
];

const INTERFACE_NAMING = [
  'warn',
  { selector: 'interface', format: ['PascalCase'], custom: { regex: '^I[A-Z]', match: true } },
];

const TYPE_FILES = ['src/**/*.interface.ts', 'src/**/types/**', 'src/**/*.d.ts'];
const GENERATED = ['src/components/ui/**', 'src/routeTree.gen.ts'];

const eslintConfig = [
  { ignores: ['node_modules/**', '.next/**', 'next-env.d.ts', 'dist/**', 'src/components/ui/**', 'src/components/evilcharts/**', 'src/api/generated/**'] },
  ...compat.extends('next/core-web-vitals', 'next/typescript'),
  {
    rules: {
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          ignoreRestSiblings: true,
        },
      ],
      'react/react-in-jsx-scope': 'off',
      'react/prop-types': 'off',
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },
  // Regras de padrão de código: 'warn' até zerar o backlog; depois virar 'error'.
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: [...TYPE_FILES, ...GENERATED],
    rules: {
      'no-restricted-syntax': ['warn', ...STYLE_RULES, ...TYPE_LOCATION_RULES],
      '@typescript-eslint/consistent-type-definitions': ['warn', 'interface'],
      '@typescript-eslint/naming-convention': INTERFACE_NAMING,
    },
  },
  // O próprio helper de data é o único lugar que pode usar new Date.
  {
    files: ['src/lib/date.ts'],
    rules: {
      'no-restricted-syntax': [
        'warn',
        ...STYLE_RULES.filter((rule) => rule !== RAW_DATE_RULE),
        ...TYPE_LOCATION_RULES,
      ],
    },
  },
  {
    files: TYPE_FILES,
    ignores: GENERATED,
    rules: {
      'no-restricted-syntax': ['warn', ...STYLE_RULES],
      '@typescript-eslint/naming-convention': INTERFACE_NAMING,
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: GENERATED,
    plugins: { blocking: BLOCKING_PLUGIN },
    rules: { 'blocking/no-restricted-syntax': ['error', ...BLOCKING_RULES] },
  },
];

export default eslintConfig;

import { FlatCompat } from '@eslint/eslintrc';
import { dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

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
  {
    selector: "NewExpression[callee.name='Date']",
    message: 'Usar a lib de data do repo em vez de new Date.',
  },
];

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
  {
    files: TYPE_FILES,
    ignores: GENERATED,
    rules: {
      'no-restricted-syntax': ['warn', ...STYLE_RULES],
      '@typescript-eslint/naming-convention': INTERFACE_NAMING,
    },
  },
];

export default eslintConfig;

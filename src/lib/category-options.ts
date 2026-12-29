import type { Category } from '@/api/generated';
import type { Option } from '@/types/components-forms.type';

export const findByCategoryName = (categories: Category[], name: string) => {
  const wanted = name.trim().toLowerCase();
  return categories.find((category) => category.name.trim().toLowerCase() === wanted);
};

export const categoryOptions = (
  categories: Category[],
  current: Pick<Category, 'id' | 'name'> | undefined
) => {
  const options: Option[] = categories.map(({ id, name }) => ({ label: name, value: id }));
  if (!current) return options;
  if (categories.some((category) => category.id === current.id)) return options;
  options.push({ label: `${current.name} (oculta)`, value: current.id });
  return options;
};

export const withUnnamedCategory = (options: Option[], id: string) => {
  if (options.some((option) => option.value === id)) return options;
  return [...options, { label: 'Categoria oculta', value: id }];
};

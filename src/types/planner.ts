import { AutoTamilEventKey } from '../utils/tamilCalendar';

export type MealSlotKey = 'breakfast' | 'lunch' | 'snack' | 'dinner';

export type VegTagKey = AutoTamilEventKey | 'custom_veg';

export type DishCategory = 'veg' | 'non_veg';

export type GroceryAisle =
  | 'produce'
  | 'grains_pulses'
  | 'dairy_spices'
  | 'protein_nonveg';

export type DishStyleTag =
  | 'dosa_idli'
  | 'meals'
  | 'pongal_variety'
  | 'biryani'
  | 'high_protein'
  | 'snack';

export interface IngredientItem {
  id: string;
  nameEn: string;
  nameTa: string;
  quantityHint: string;
  aisle: GroceryAisle;
}

export interface Dish {
  id: string;
  nameEn: string;
  nameTa: string;
  slot: MealSlotKey;
  category: DishCategory;
  styleTag?: DishStyleTag;
  imageUrl?: string;
  calories: number;
  proteinG: number;
  defaultNoteEn: string;
  defaultNoteTa: string;
  defaultPrepEn?: string;
  defaultPrepTa?: string;
  ingredients: IngredientItem[];
  isCustom?: boolean;
}

export interface PlannedMeal {
  dishId: string;
  nameEn: string;
  nameTa: string;
  category: DishCategory;
  imageUrl?: string;
  calories: number;
  proteinG: number;
  noteEn: string;
  noteTa: string;
  nightBeforePrepEn?: string;
  nightBeforePrepTa?: string;
  ingredients: IngredientItem[];
}

export interface DayPlan {
  dateISO: string;
  /** Manual pure-veg toggle (true = forced pure veg; undefined = follow Tamil calendar) */
  customVeg?: boolean;
  meals: Partial<Record<MealSlotKey, PlannedMeal>>;
}

export type ShareLanguage = 'en' | 'ta' | 'bilingual';

export interface VegTagMeta {
  key: VegTagKey;
  labelEn: string;
  labelTa: string;
}

export interface MealSlotMeta {
  key: MealSlotKey;
  labelEn: string;
  labelTa: string;
  emoji: string;
}

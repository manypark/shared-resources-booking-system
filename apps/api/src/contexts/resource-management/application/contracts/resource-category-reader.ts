export interface ResourceCategory {
  readonly categoryId       : string;
  readonly label            : string;
  readonly svgKey           : string;
  readonly allowsLocation   : boolean;
}

export interface ResourceCategoryReader {
  findById(categoryId: string): Promise<ResourceCategory | null>;
}

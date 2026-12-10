// The static release substitutes its content-addressed asset table here.
export const asset = path => new URL('./build/' + path, import.meta.url);

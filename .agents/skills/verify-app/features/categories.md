# Categories

People organize spending and income into categories and sub-categories, each with a color and an icon.

## Sub-features

- Add, rename, recolor, and change the icon of a category.
- Add, rename, archive, and restore sub-categories.
- Archive and restore a category.
- Delete a category or sub-category that nothing uses.
- Switch between spending and income.

## How to get to it

- Settings, then `Categories`: `/settings/categories`. Income is `/settings/categories?kind=income`.
- `Add` on that screen: `/settings/categories/new`. Android names the button `Add a category`.
- A row on that screen, or a tile on Home: `/settings/categories/$id`.

## Driving it

- **Add.** Open `/settings/categories/new?kind=spending`, type a `Name`, choose `Color 5`, then `Save`. The app goes back, and Home shows the tile. `query categories:list` ends with the new name and color `4`, because colors count from 0.
- **Add a sub-category.** Open the category, type in `New sub-category`, then `Add`. A row shows with `Archive <name>` beside it.
- **Archive a sub-category.** Choose `Archive <name>`, then `Archive` to confirm. It turns into `Restore <name>`.
- **Archive the category.** Choose `Archive`, then `Archive` again. The app goes back, and the tile is gone from Home.
- **Delete a sub-category.** Choose `Delete <name>`, then `Delete`. The row goes.
- **Delete a category.** Choose `Delete`, then `Delete` again. The app goes back, and its sub-categories go too. An archived one has `Delete <name>` beside `Restore`. One in use stays, and says why: `It has transactions, so it can't be deleted`, `Delete the recurring items that use it first`, or `Delete its budget first`.
- **Android.** Open `spending-tracker://settings/categories/new?kind=income`, and do the same steps.

## Gotchas

- On web, text typed right after opening a page can disappear. Wait for the page's text first, then check the field's value before saving.
- `Save` stays disabled until there's a name.

import { useSearchParams } from "react-router-dom";
import { categoriesForBrowsing } from "../categories";
import { CategoryIcon, EmptyState, GridPicker, ItemCard, useGridClass } from "../components";
import { searchItems } from "../data";
import { Icon } from "../Icon";
import { useStore } from "../store";

export default function Explore() {
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const { allItems } = useStore();
  const gridClass = useGridClass();
  const { matchedCategory, normalized, results } = searchItems(query, allItems);

  const setQuery = (value: string) => setParams(value ? { q: value } : {}, { replace: true });

  return (
    <div className="explore-page">
      <section className="explore-hero">
        <div className="container explore-hero-inner">
          <h1>Find it from an Anteater.</h1>
          <form className="hero-search explore-hero-search" role="search" onSubmit={(event) => event.preventDefault()}>
            <Icon name="search" size={24} />
            <label htmlFor="explore-search" className="sr-only">
              Search items
            </label>
            <input
              id="explore-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="What do you need?"
              autoComplete="off"
            />
            {query && (
              <button type="button" className="explore-clear" aria-label="Clear search" onClick={() => setQuery("")}>
                <Icon name="x" size={18} />
              </button>
            )}
          </form>
          <div className="explore-chips" aria-label="Item categories">
            <button className={!matchedCategory && !normalized ? "active" : ""} onClick={() => setQuery("")}>
              All
            </button>
            <button className={normalized === "bundle" ? "active" : ""} onClick={() => setQuery("Bundle")}>
              <Icon name="layers" size={16} />
              Bundles
            </button>
            {categoriesForBrowsing().map((category) => (
              <button
                className={matchedCategory === category.name ? "active" : ""}
                key={category.name}
                onClick={() => setQuery(category.name)}
              >
                <CategoryIcon name={category.name} size={16} />
                {category.name}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="container explore-results">
        <div className="explore-heading">
          <div>
            <span>{matchedCategory ?? (normalized ? `Results for “${query.trim()}”` : "Everything near campus")}</span>
            <h2>
              {results.length} {results.length === 1 ? "item" : "items"} available
            </h2>
          </div>
          <GridPicker />
        </div>

        {results.length ? (
          <div className={gridClass}>
            {results.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="Nothing matches yet"
            body="Try a broader search, like “speaker”, “bike”, or “camping”, or pick a category above."
            action={{ to: "/explore", label: "Show all items" }}
          />
        )}
      </div>
    </div>
  );
}

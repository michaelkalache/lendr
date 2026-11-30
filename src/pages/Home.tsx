import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { categoriesForBrowsing, type Category } from "../categories";
import { Anteater, BundleCard, CategoryIcon, GridPicker, ItemCard, useGridClass } from "../components";
import { firstName, photoSrc } from "../data";
import { formatRange } from "../dates";
import { Icon } from "../Icon";
import { spotName } from "../spots";
import { displayStatus, isOverdue, stageOf, turnOf, useStore, type BorrowRequest } from "../store";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

/** Quick picks under the hero search: label shown, what it searches, and its icon. */
const QUICK_PICKS: { label: string; query: string; icon: Category }[] = [
  { label: "Projectors", query: "Projectors", icon: "Projectors" },
  { label: "Cameras", query: "Cameras", icon: "Cameras" },
  { label: "Tents", query: "tent", icon: "Outdoors" },
  { label: "Speakers", query: "speaker", icon: "Audio" },
  { label: "Bikes", query: "bike", icon: "Bikes & Scooters" },
];

/** The big price cards that float over the hero's edges. */
const HERO_CARDS: { icon: Category; name: string; price: number; className: string }[] = [
  { icon: "Projectors", name: "Mini projector", price: 8, className: "hero-card-a" },
  { icon: "Outdoors", name: "2-person tent", price: 6, className: "hero-card-b" },
  { icon: "Tools", name: "Power drill", price: 5, className: "hero-card-c" },
];

const STRIP_KEY = "lendr.strip.dismissed";

type Notice = { key: string; text: string; photo?: string; to?: string; action?: string; onAction?: () => void };

export default function Home() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const { requests, incoming, allItems, findItem, ownerOf, person, me, myListings, hasRecoveryCode, makeRecoveryCode, reviewForRequest } =
    useStore();
  const gridClass = useGridClass();
  const bundleRow = useRef<HTMLDivElement>(null);
  const scrollBundles = (direction: 1 | -1) => {
    const row = bundleRow.current;
    const card = row?.querySelector<HTMLElement>(".bundle-card");
    if (!row || !card) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    row.scrollBy({ left: direction * (card.offsetWidth + 20), behavior: reduce ? "auto" : "smooth" });
  };
  const bundles = allItems.filter((item) => item.bundle);
  const singles = allItems.filter((item) => !item.bundle);
  const pending = requests.find((request) => displayStatus(request) === "pending");
  const pendingItem = pending ? findItem(pending.itemId) : undefined;

  // The most useful next step, if anything is waiting on me.
  const todo = (() => {
    const pick = (request: BorrowRequest | undefined, label: string, text: (title: string) => string) => {
      const item = request && findItem(request.itemId);
      return request && item ? { request, item, label, text: text(item.title) } : null;
    };
    const lend = incoming.find((request) => turnOf(request) === "lender");
    const borrow = requests.find((request) => turnOf(request) === "borrower");
    const rate = requests.find((request) => request.status === "completed" && !reviewForRequest(request.id));
    if (borrow) {
      const stage = stageOf(borrow);
      return stage === "ready"
        ? pick(borrow, "Ready for pickup", (title) => `${title} at ${spotName(borrow.pickupSpot)}`)
        : pick(borrow, isOverdue(borrow) ? "Overdue" : "Return when done", (title) => `${title} to ${spotName(borrow.returnSpot)}`);
    }
    if (lend) {
      const stage = stageOf(lend);
      const who = firstName(person(lend.borrowerId).name);
      return stage === "pending"
        ? pick(lend, "New request", (title) => `${who} wants your ${title}`)
        : stage === "approved"
          ? pick(lend, "Drop it off", (title) => `${title} at ${spotName(lend.pickupSpot)}`)
          : pick(lend, "Confirm it’s back", (title) => `${who} returned your ${title}`);
    }
    if (rate) return pick(rate, "How was it?", (title) => `Rate the ${title}`);
    return null;
  })();

  // One slim strip for everything that needs attention.
  const notices: Notice[] = [];
  if (todo) {
    notices.push({
      key: `todo:${todo.request.id}:${todo.label}`,
      text: `${todo.label}: ${todo.text}`,
      photo: photoSrc(todo.item),
      to: "/activity",
      action: "Open",
    });
  } else if (pending && pendingItem) {
    notices.push({
      key: `pending:${pending.id}`,
      text: `Waiting for ${firstName(ownerOf(pendingItem).name)}: ${pendingItem.title}, ${formatRange(pending.start, pending.end)}`,
      photo: photoSrc(pendingItem),
      to: "/activity",
      action: "View",
    });
  }
  if (hasRecoveryCode === false) {
    notices.push({
      key: "recovery",
      text: "Set up password recovery so you can reset a forgotten password.",
      action: "Get my code",
      onAction: () => void makeRecoveryCode(),
    });
  }
  const signature = notices.map((notice) => notice.key).join("|");
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(STRIP_KEY) ?? "";
    } catch {
      return "";
    }
  });
  const dismiss = () => {
    setDismissed(signature);
    try {
      sessionStorage.setItem(STRIP_KEY, signature);
    } catch {
      /* private mode: dismissing still works for this visit */
    }
  };
  const showStrip = notices.length > 0 && dismissed !== signature;

  const explore = (value: string) =>
    navigate(`/explore${value.trim() ? `?q=${encodeURIComponent(value.trim())}` : ""}`);

  return (
    <div className="home-page">
      <section className="home-hero">
        <div className="hero-ring" aria-hidden="true" />
        <div className="home-hero-inner">
          <p className="home-hello">
            {greeting()}, {firstName(me?.name ?? "")}
          </p>
          <h1>
            Borrow it on campus.
            <br />
            Keep creating.
          </h1>
          <form
            className="hero-search"
            role="search"
            onSubmit={(event) => {
              event.preventDefault();
              explore(query);
            }}
          >
            <Icon name="search" size={26} />
            <label htmlFor="home-search" className="sr-only">
              Search items
            </label>
            <input
              id="home-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="What do you need?"
              autoComplete="off"
            />
            <button type="submit">Search</button>
          </form>
          <div className="hero-picks" aria-label="Popular searches">
            {QUICK_PICKS.map((pick) => (
              <button key={pick.label} type="button" onClick={() => explore(pick.query)}>
                <CategoryIcon name={pick.icon} size={18} />
                {pick.label}
              </button>
            ))}
          </div>
        </div>

        <div className="hero-cards" aria-hidden="true">
          {HERO_CARDS.map((card) => (
            <div key={card.name} className={`hero-price-card ${card.className}`}>
              <span className="hero-price-icon">
                <CategoryIcon name={card.icon} size={34} />
              </span>
              <span className="hero-price-name">{card.name}</span>
              <span className="hero-price">
                <b>${card.price}</b> / day
              </span>
            </div>
          ))}
        </div>
        <Anteater className="home-hero-anteater" />
      </section>

      <div className="home-after-hero">
        {showStrip && (
          <div className="container">
            <div className="attention-strip" role="status">
              <ul>
                {notices.map((notice) => (
                  <li key={notice.key}>
                    {notice.photo ? <img src={notice.photo} alt="" /> : <Icon name="key" size={18} />}
                    <span>{notice.text}</span>
                    {notice.to ? (
                      <Link to={notice.to}>{notice.action}</Link>
                    ) : (
                      <button type="button" onClick={notice.onAction}>
                        {notice.action}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
              <button type="button" className="strip-close" aria-label="Dismiss" onClick={dismiss}>
                <Icon name="x" size={16} />
              </button>
            </div>
          </div>
        )}

        <section className="container category-rail-section" aria-labelledby="categories-title">
          <div className="section-title">
            <h2 id="categories-title">Browse by category</h2>
            <Link to="/explore" className="text-link">
              See all
            </Link>
          </div>
          <div className="category-rail" role="list">
            {categoriesForBrowsing().map((category) => (
              <button key={category.name} role="listitem" className="rail-item" onClick={() => explore(category.name)}>
                <span className="rail-icon">
                  <CategoryIcon name={category.name} size={30} />
                </span>
                {category.name}
              </button>
            ))}
          </div>
        </section>
      </div>

      {bundles.length > 0 && (
        <section className="bundles-band" aria-labelledby="bundles-title">
          <div className="container">
            <div className="bundles-head">
              <div>
                <h2 id="bundles-title">Bundles</h2>
                <p>A whole set from one lender: one pickup, and less than borrowing each piece.</p>
              </div>
              <div className="bundles-nav">
                <button type="button" aria-label="Scroll bundles back" onClick={() => scrollBundles(-1)}>
                  <Icon name="chevron" size={20} />
                </button>
                <button type="button" aria-label="Scroll bundles forward" onClick={() => scrollBundles(1)}>
                  <Icon name="chevron" size={20} />
                </button>
              </div>
            </div>
            <div className="bundle-row" ref={bundleRow}>
              {bundles.map((item) => (
                <BundleCard key={item.id} item={item} />
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="container home-section nearby" aria-labelledby="nearby-title">
        <div className="section-title">
          <div>
            <h2 id="nearby-title">Available near you</h2>
            <p>Newest first. Samples are marked.</p>
          </div>
          <div className="section-tools">
            <GridPicker />
            <Link to="/explore" className="text-link">
              See all
            </Link>
          </div>
        </div>
        <div className={gridClass}>
          {singles.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      </section>

      <section className="band band-gold" aria-labelledby="lend-title">
        <div className="container band-lend">
          <div>
            <h2 id="lend-title">{myListings.length ? "Lend something else?" : "Got something sitting unused?"}</h2>
            <p>List it in a minute. Fellow Anteaters borrow it, and you set the price.</p>
          </div>
          <Link to="/list" className="band-button">
            <Icon name="plus" size={20} /> List an item
          </Link>
        </div>
      </section>
    </div>
  );
}

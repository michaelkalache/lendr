import { useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { BackLink, FavoriteButton } from "../components";
import { bundleSavings, bundlesContaining, firstName, initials, photoSrc } from "../data";
import { SpotCard } from "../handoff";
import { spotName } from "../spots";
import { Icon } from "../Icon";
import { useStore } from "../store";
import { RatingBadge, ReportButton, ReviewForm, ReviewList } from "../trust";
import NotFound from "./NotFound";

export default function Detail() {
  const { itemId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const {
    findItem,
    ownerOf,
    isMine,
    openThread,
    removeListing,
    allItems,
    reviewsFor,
    itemRating,
    lenderRating,
    requests,
    reviewForRequest,
  } = useStore();
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showSampleReviews, setShowSampleReviews] = useState(false);
  const item = findItem(itemId);
  if (!item) return <NotFound />;
  const owner = ownerOf(item);
  const ownerFirst = firstName(owner.name);
  const mine = isMine(item);
  const justPublished = (location.state as { published?: "new" | "updated" } | null)?.published;
  const reviews = reviewsFor(item.id);
  const rating = itemRating(item.id);
  const ownerRating = owner.sample ? null : lenderRating(owner.id);
  const parts = (item.bundle ?? []).map((id) => findItem(id)).filter((part): part is NonNullable<typeof part> => Boolean(part));
  const savings = item.bundle ? bundleSavings(item, allItems) : null;
  const inBundles = bundlesContaining(item.id, allItems);
  // A borrow of mine for this item that's been returned (and confirmed) but not reviewed yet.
  const reviewable = requests.find(
    (request) => request.itemId === item.id && request.status === "completed" && !reviewForRequest(request.id),
  );

  const messageOwner = async () => {
    setBusy(true);
    setError("");
    const result = await openThread(item.id);
    setBusy(false);
    if (result.ok) navigate(`/messages/${result.value}`);
    else setError(result.error);
  };

  const remove = async () => {
    setBusy(true);
    const result = await removeListing(item.id);
    setBusy(false);
    if (result.ok) navigate("/account", { replace: true });
    else setError(result.error);
  };

  const ownerLine = owner.rating
    ? `${owner.rating} / 5.0 · ${owner.lends} completed lends`
    : ownerRating
      ? `${ownerRating.average.toFixed(1)} / 5.0 lender rating from ${ownerRating.count} item ${ownerRating.count === 1 ? "review" : "reviews"}`
      : owner.program
        ? owner.program
        : "UCI student";

  return (
    <div className="container detail-page">
      <div className="desktop-only">
        <BackLink to={mine ? "/account" : "/explore"} label={mine ? "Back to your listings" : "Back to listings"} />
      </div>

      {justPublished && (
        <div className="publish-banner" role="status">
          <Icon name="check" />
          <span>
            <b>{justPublished === "new" ? "Your listing is live." : "Listing updated."}</b> Everyone on lendr can now
            find it in Discover and Explore.
          </span>
        </div>
      )}
      {mine && item.hiddenAt && (
        <div className="hidden-banner" role="status">
          <Icon name="flag" />
          <span>
            <b>This listing is hidden while we review reports.</b> Other students can’t see or request it right now. If
            you think this is a mistake, message the lendr team.
          </span>
        </div>
      )}
      {item.sample && (
        <div className="sample-banner" role="note">
          <Icon name="shield" />
          <span>
            <b>Sample listing.</b> This shows how lendr works. There’s no real lender behind it, so it can’t be
            requested. <Link to="/explore">See real listings</Link>
          </span>
        </div>
      )}

      <div className="split">
        <div className="split-main">
          <div className="detail-photo">
            <img src={photoSrc(item)} alt={item.alt} />
            <button
              className="floating back mobile-only"
              onClick={() => (location.key === "default" ? navigate("/") : navigate(-1))}
              aria-label="Go back"
            >
              <Icon name="arrow" />
            </button>
            {!mine && <FavoriteButton itemId={item.id} className="floating save" />}
          </div>

          <div className="detail-body">
            {/* ── 1. The essentials: what it is, what it costs, how it's rated */}
            <div className="detail-meta">
              {item.bundle && (
                <span className="bundle-tag">
                  <Icon name="layers" size={14} /> Bundle · {parts.length} items
                </span>
              )}
              <span className="availability">
                <i /> {mine ? (item.hiddenAt ? "Your listing · hidden for review" : "Your listing · live") : item.sample ? "Sample" : "Available"}
              </span>
              <span className="detail-distance">
                <Icon name="map" size={15} /> {item.distance}
              </span>
            </div>
            <h1>{item.title}</h1>
            <div className="detail-price-row">
              <div className="price">
                <strong>${item.price}</strong> / day
                {savings && savings.saves > 0 && <s className="was-price">${savings.separate}</s>}
              </div>
              {savings && savings.saves > 0 && <span className="save-pill">Save {savings.percent}%</span>}
              {rating && (
                <a href="#reviews" className="detail-rating">
                  <Icon name="star" size={15} filled /> <b>{rating.average.toFixed(1)}</b> <small>/ 5.0 ({rating.count})</small>
                </a>
              )}
            </div>

            {/* ── 2. For bundles: what you get, and what it saves */}
            {item.bundle && (
              <section className="details-block bundle-block">
                <h2>What’s included</h2>
                <ul className="bundle-parts">
                  {parts.map((part) => (
                    <li key={part.id}>
                      <Link to={`/items/${part.id}`}>
                        <img src={photoSrc(part)} alt="" />
                        <span>
                          <b>{part.title}</b>
                        </span>
                        <em className="part-price">${part.price}/day</em>
                        <Icon name="chevron" size={16} />
                      </Link>
                    </li>
                  ))}
                </ul>
                {savings && savings.saves > 0 && (
                  <p className="bundle-total">
                    <span>
                      Separately <s>${savings.separate}/day</s>
                    </span>
                    <span>
                      Together <b>${item.price}/day</b>
                    </span>
                    <span className="bundle-total-save">
                      You save ${savings.saves}/day
                    </span>
                  </p>
                )}
              </section>
            )}

            {/* ── 3. Quick facts */}
            <dl className="quick-facts">
              <div>
                <dt>
                  <Icon name="map" size={16} /> Pickup
                </dt>
                <dd>{spotName(item.pickup)}</dd>
              </div>
              <div>
                <dt>
                  <Icon name="calendar" size={16} /> Week max
                </dt>
                <dd>${item.price * 4} for 7 days</dd>
              </div>
              <div>
                <dt>
                  <Icon name="shield" size={16} /> Covered up to
                </dt>
                <dd>${item.coverage}</dd>
              </div>
            </dl>

            {/* ── 4. Who's lending */}
            <Link to={`/people/${owner.id}`} className="owner-card owner-link">
              <div className="avatar">{initials(owner.name)}</div>
              <div>
                <h3>
                  {mine ? `${owner.name} (you)` : owner.name}{" "}
                  {!owner.sample && (
                    <span>
                      <Icon name="shield" size={15} /> UCI email
                    </span>
                  )}
                </h3>
                <p>
                  {(owner.rating || ownerRating) && <Icon name="star" size={14} filled />} {ownerLine}
                </p>
              </div>
              <span className="owner-link-cta">
                {mine ? "Your profile" : "Profile"} <Icon name="chevron" size={16} />
              </span>
            </Link>

            {!mine && !item.sample && (
              <button className="message-owner" onClick={messageOwner} disabled={busy}>
                <Icon name="message" />
                <span>
                  <b>Message {ownerFirst}</b>
                  <small>Ask about availability or the item</small>
                </span>
                <Icon name="chevron" />
              </button>
            )}
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}

            {/* ── 5. Details, for those who want them */}
            <section className="details-block">
              <h2>About this {item.bundle ? "bundle" : "item"}</h2>
              <p>{item.description}</p>
            </section>

            {inBundles.length > 0 && (
              <div className="in-bundle">
                <Icon name="layers" size={16} />
                <span>
                  Also part of{" "}
                  {inBundles.map((bundle, i) => (
                    <span key={bundle.id}>
                      {i > 0 && ", "}
                      <Link to={`/items/${bundle.id}`}>{bundle.title}</Link>
                    </span>
                  ))}
                </span>
              </div>
            )}

            <section className="details-block">
              <h2>Drop-off & return</h2>
              <p className="muted-line">
                No meetup needed: {mine ? "you leave" : `${ownerFirst} leaves`} it at the spot, you pick it up, and return it
                there. <Link to="/help#spots">How drop-offs work</Link>
              </p>
              <SpotCard label="USUAL DROP-OFF SPOT" spotId={item.pickup ?? ""} />
            </section>

            <section className="details-block reviews-block" id="reviews">
              <div className="reviews-head">
                <h2>Reviews</h2>
                {rating && <RatingBadge rating={rating} />}
              </div>
              {reviewable && (
                <div className="review-prompt">
                  <ReviewForm requestId={reviewable.id} itemTitle={item.title} />
                </div>
              )}
              {reviews.length === 0 ? (
                <p className="muted-line">
                  No reviews yet. Students who borrow this {item.bundle ? "bundle" : "item"} can rate it once they’ve
                  returned it.
                </p>
              ) : rating?.sample && !showSampleReviews ? (
                <button type="button" className="reviews-reveal" onClick={() => setShowSampleReviews(true)}>
                  <span>
                    <b>See {reviews.length} example {reviews.length === 1 ? "review" : "reviews"}</b>
                    <small>Samples that show how reviews look, not from real borrowers</small>
                  </span>
                  <Icon name="chevron" size={16} />
                </button>
              ) : (
                <ReviewList reviews={reviews} />
              )}
            </section>

            <details className="damage-policy">
              <summary className="policy-title">
                <span>
                  <Icon name="shield" />
                </span>
                <div>
                  <h2>If something gets damaged</h2>
                  <p>Covered up to ${item.coverage} · tap for how it works</p>
                </div>
                <Icon name="chevron" size={18} />
              </summary>
              <ol>
                <li>
                  <b>Document it.</b> Snap a photo at pickup and at return, and share it in the chat.
                </li>
                <li>
                  <b>Lendr reviews.</b> Report within 24 hours; we compare photos and messages.
                </li>
                <li>
                  <b>Borrower is responsible</b> for verified damage beyond normal wear, up to the agreed repair or
                  replacement value (${item.coverage} for this {item.bundle ? "bundle" : "item"}).
                </li>
              </ol>
            </details>

            {!mine && !item.sample && (
              <div className="report-row">
                <ReportButton target={{ listingId: item.id }} name={item.title} />
                <Link to="/safety" className="text-link small">
                  How we keep lendr safe
                </Link>
              </div>
            )}
          </div>
        </div>

        <aside className="split-aside">
          {mine ? (
            <div className="action-card">
              <div className="desktop-only action-card-head">
                <div className="price">
                  <strong>${item.price}</strong> / day
                </div>
                <p>This is your listing. Requests show up in Activity → Lending.</p>
              </div>
              {confirmRemove ? (
                <div className="remove-confirm">
                  <p>Remove this listing? Any open requests for it are closed too.</p>
                  <div>
                    <button className="secondary" onClick={() => setConfirmRemove(false)}>
                      Keep it
                    </button>
                    <button className="primary danger" onClick={remove} disabled={busy}>
                      {busy ? "Removing…" : "Remove"}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="owner-actions">
                  <button className="secondary" onClick={() => setConfirmRemove(true)}>
                    Remove
                  </button>
                  <Link className="primary link-button" to={`/items/${item.id}/edit`}>
                    Edit listing
                  </Link>
                </div>
              )}
            </div>
          ) : item.sample ? (
            <div className="action-card">
              <div className="desktop-only action-card-head">
                <div className="price">
                  <strong>${item.price}</strong> / day
                  {savings && savings.saves > 0 && <span className="save-pill">Save {savings.percent}%</span>}
                </div>
                <p>Sample listings can’t be borrowed.</p>
              </div>
              <Link className="primary link-button" to="/list">
                List a real item like this
              </Link>
              <p className="action-note">Real listings from Anteaters appear first in Discover.</p>
            </div>
          ) : (
            <div className="action-card">
              <div className="desktop-only action-card-head">
                <div className="price">
                  <strong>${item.price}</strong> / day
                  {savings && savings.saves > 0 && <span className="save-pill">Save {savings.percent}%</span>}
                </div>
                <p>{ownerFirst} has 24 hours to approve or decline your request.</p>
              </div>
              <Link className="primary link-button" to={`/items/${item.id}/request`}>
                Check dates & request
              </Link>
              <p className="action-note">Pay {ownerFirst} directly once you pick it up. Nothing is charged online.</p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

/* ---- js/main.js (settings at the top) ---- */
/* ==========================================================================
   Faith Works — runtime settings (public; never put API keys or private
   webhook URLs here). See docs/06_Forms_and_Lead_Capture_Specification.docx.

   forms.mode
     "preview"  : staging. Forms validate and show what would be recorded,
                  but nothing is sent or stored, and no false success is shown.
     "endpoint" : forms POST JSON to forms.endpoint. Success is shown only when
                  it answers 2xx with { ok: true }. The CMS no longer takes
                  submissions (cms/README.md §13), so there is no endpoint to set.
     Every live form is a GoHighLevel embed, which replaces the designed forms,
     so this setting is unused.
   starterKit.downloadUrl : the approved kit file. null until the PDF is final.
   ========================================================================== */
window.FW_CONFIG = {
  forms: {
    mode: "preview",
    endpoint: "",
    timeoutMs: 15000
  },
  starterKit: {
    downloadUrl: null,
    version: "v1.0-draft"
  },
  consentWordingVersion: "marketing-optin-v1-draft",
  contactEmail: "ibelieve@faithph.ai"
};


/* ---- js/main.js ---- */
/* ==========================================================================
   Faith Works — site interactions (every page)
   1. Helpers  2. Motion setup (split headings, draw paths, reveals)
   3. Header + navigation  4. Tablists (home: examples, journey)
   5. Program selector and showcase (learn), 5b. programs split (home)  6. Starter kit thank-you  7. Analytics events
   8. Event Calendar (workshops)  9. Testimonial photos  10. Hero node web wires
   11. Logo strip pause  12. Testimonial carousel  13. Video (click to load) and booking
   14. Article contents (sticky sidebar)  15. Resource search and filters  16. Share this (articles)
   17. Card pager (professionals: challenges)  18. Event gallery marquee
   19. Event buttons after the event  20. Event photo slideshows  22. Event announcement bar
   21. CMS sections put in after load (GHL pages)
   Each module checks that its elements exist, so one file serves every page.
   Motion lives in CSS; this file adds/removes state classes, except the pointer-driven hero
   and the testimonial deck, which need per-frame values.
   ========================================================================== */
/* If this file is loaded twice (e.g. a page pasted twice into one GHL Custom Code element), the
   second copy does nothing: running twice sets every GSAP "from" animation up twice, and the
   second starts from the first one's hidden state, which leaves things (the kit story frame)
   invisible for good. */
window.__fwMainDup = !!window.__fwMainLoaded;
window.__fwMainLoaded = true;
(function () {
  "use strict";
  if (window.__fwMainDup) return; // this file already ran on the page (see the top)

  /* ---- 1. Helpers --------------------------------------------------------- */
  var doc = document;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function $(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }
  function replay(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
  function swap(el, update) {
    if (reduceMotion) { update(); return; }
    el.classList.add("is-swapping");
    setTimeout(function () { update(); el.classList.remove("is-swapping"); }, 200);
  }

  function fill(listEl, items) {
    listEl.replaceChildren.apply(listEl, items.map(function (t, i) {
      var li = doc.createElement("li");
      li.textContent = t;
      li.style.setProperty("--c", i);
      return li;
    }));
  }
  function stagger(list, prop) { list.forEach(function (el, i) { el.style.setProperty(prop || "--c", i); }); }

  // Analytics: pushes named events to a data layer if a tag manager is installed.
  // Never include names, emails or message text (brief §6, §14).
  var track = window.fwTrack = function (name, params) {
    window.dataLayer = window.dataLayer || [];
    var e = { event: name, page_path: location.pathname };
    for (var k in params || {}) e[k] = params[k];
    window.dataLayer.push(e);
  };

  /* ---- 2. Motion setup ---------------------------------------------------- */
  $$("[data-split]").forEach(function (h) {
    var lines = h.innerHTML.split(/<br\s*\/?>/i);
    h.innerHTML = lines.map(function (line, i) {
      return '<span class="line" style="--l:' + i + '"><span>' + line.trim() + "</span></span>";
    }).join(" ");
  });
  $$("[data-draw] path").forEach(function (p) { p.setAttribute("pathLength", "1"); });
  stagger($$(".fpills li"));
  stagger($$(".fout__rows li"));
  stagger($$(".faq details"), "--q");

  // Reveal once in view; pause anything running again when a block leaves the viewport
  var revealables = $$("[data-reveal]");
  if (!("IntersectionObserver" in window)) {
    revealables.forEach(function (el) { el.classList.add("is-in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var el = entry.target;
        if (entry.isIntersecting) {
          el.classList.remove("is-off");
          if (!el.classList.contains("is-in")) {
            requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add("is-in"); }); });
          }
        } else if (el.classList.contains("is-in")) {
          el.classList.add("is-off");
        }
        el.dispatchEvent(new CustomEvent("fw:visibility", { detail: entry.isIntersecting }));
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    revealables.forEach(function (el) { io.observe(el); });
  }

  /* ---- 3. Header + navigation -------------------------------------------- */
  /* Nav dropdowns: "Learn AI" and "About" gain a small panel of related pages. They're built here, not
     in each page's markup, so every page (the GHL ones too) gets them from the CDN. Without JS the two
     parent links still work as plain links. Desktop: opens on hover, or with the chevron button
     (Enter/Space), Esc closes. Phones: the sub-pages sit indented under their parent in the menu. */
  var NAV_ICONS = {
    learn: '<path class="i-l" d="M12 9.6c-1.9-1.3-4.4-2-7.5-2v11c3.1 0 5.6.7 7.5 2 1.9-1.3 4.4-2 7.5-2v-11c-3.1 0-5.6.7-7.5 2z"/><path class="i-l" d="M12 9.6v11"/><circle class="i-f i-ko" cx="12" cy="4.4" r="3.4"/><path class="i-w" d="M12 3v2.8M10.6 4.4h2.8"/>',
    events: '<rect class="i-l" x="3" y="5" width="16.5" height="15.5" rx="3"/><path class="i-l" d="M3 10h16.5M7.5 3v4M15 3v4"/><rect class="i-f i-ko" x="12.4" y="12.6" width="9" height="9" rx="2.4"/><path class="i-w" d="m14.6 17.2 1.5 1.5 2.9-3"/>',
    community: '<svg x="0" y="0" width="24" height="24" viewBox="-8 -4 722 732"><path class="i-p" fill-rule="evenodd" d="M348 721C344 718 308 686 296 672C280 655 271 641 266 626C262 615 262 600 266 590C275 561 304 546 330 555C338 558 342 560 348 566L353 570L358 565C368 556 382 551 395 552C408 554 418 559 428 569C438 580 442 592 442 608C442 628 434 644 415 666C404 678 364 716 359 720C354 724 352 724 348 721ZM377 676C407 647 416 634 421 618C425 601 418 584 405 576C402 574 399 574 394 573C381 572 373 576 366 587C360 595 358 597 354 598C350 598 350 598 345 593C330 576 326 573 315 573C303 573 292 580 287 591C285 596 284 598 285 608C285 621 286 625 294 637C303 651 311 660 347 694C350 697 353 699 353 699C353 699 364 689 377 676ZM224 640C215 635 192 619 180 609C165 597 142 575 140 570C138 566 138 563 138 544L138 523L141 519C143 518 146 516 147 516C150 516 155 519 156 521C157 522 157 531 157 542L157 561L164 569C179 586 198 601 225 618C238 626 240 628 241 632C241 635 241 636 238 639C234 643 232 644 224 640ZM471 642C469 641 467 639 466 638C464 636 465 630 467 627C468 626 478 619 489 612C514 596 522 590 537 574L548 563L548 544C548 534 548 524 549 523C550 520 556 516 559 516C560 516 563 518 565 519L568 523L568 544C568 564 568 565 566 569C562 576 534 604 517 617C502 628 480 641 476 642C475 643 472 642 471 642ZM6 578C5 578 3 576 2 574C0 572 0 572 0 536C1 503 1 500 3 492C7 476 15 463 28 451C35 444 46 436 54 433L58 431L48 422C41 414 38 411 35 404C29 392 28 385 28 372C29 355 34 342 46 329C60 314 83 306 103 310C132 317 152 341 154 372C155 392 149 408 134 422L125 431L129 433C132 434 136 437 140 439C157 451 164 460 190 505C207 535 214 544 228 556C236 564 238 566 236 571C235 576 232 578 227 578C222 578 218 575 209 566C196 552 186 537 171 512C159 489 155 483 147 473C136 459 123 450 109 446C101 445 83 445 74 446C55 450 36 466 27 484C21 496 20 500 20 538C19 574 18 576 14 578C10 579 9 579 6 578ZM475 578C472 576 469 572 469 568C470 565 472 562 482 552C496 538 499 534 518 500C536 469 541 462 551 452C558 446 571 436 578 432L582 431L574 423C559 410 553 396 552 377C552 367 552 364 554 358C563 324 596 304 628 310C640 313 649 318 658 327C666 336 671 342 675 353C677 360 677 362 677 374C678 386 677 388 675 394C672 405 666 415 657 423C650 430 649 431 651 432C654 432 670 443 675 447C687 458 699 476 703 492C705 500 705 504 706 536L706 572L703 575C701 578 700 578 696 578C693 578 691 578 690 576L687 574L687 539C686 510 686 502 684 496C679 477 665 460 646 452C636 447 628 445 614 445C602 445 594 446 584 452C567 460 557 472 536 510C518 541 503 560 490 572C485 576 480 579 478 579C478 579 476 578 475 578ZM109 415C133 404 143 376 130 353C125 343 116 336 105 332C100 330 97 330 89 330C80 330 78 331 72 334C54 343 44 363 47 381C50 398 62 412 78 417C82 419 86 419 93 419C101 418 104 418 109 415ZM628 417C636 415 642 411 647 405C664 388 664 362 648 344C630 325 600 325 582 344C570 358 567 377 575 394C578 400 586 409 592 413C602 419 616 421 628 417ZM148 313C144 310 143 305 145 300C148 293 158 275 166 263C173 253 174 251 174 247C174 243 174 242 171 240C167 237 166 236 162 238C157 241 140 265 129 286C123 297 121 299 115 298C112 298 108 292 108 289C108 283 122 257 136 238C147 224 149 222 157 220C163 217 163 217 165 212C167 204 171 198 181 190C208 166 239 145 260 136C272 131 287 126 300 123C305 122 310 121 311 120C312 120 310 118 307 115C292 97 286 73 291 52C294 38 299 30 310 20C319 10 326 6 338 2C348 -0 363 1 373 4C388 10 401 21 408 36C414 48 416 57 416 71C415 88 411 99 399 113C396 118 394 120 395 120C396 121 400 122 404 123C427 127 459 141 479 154C490 162 531 195 535 199C538 203 542 212 542 215C542 216 544 217 548 219C557 222 564 230 577 249C589 267 598 284 598 289C598 294 594 298 588 298C586 298 584 298 584 297C583 296 579 291 576 285C570 272 562 260 553 247C546 238 542 236 537 238C534 239 531 244 531 247C531 248 535 256 540 264C551 282 558 294 560 300C563 309 560 315 552 315C547 315 546 313 539 300C536 293 530 284 527 278C523 272 518 264 516 259L512 250L506 249C498 247 494 245 484 236C467 221 448 209 430 202L424 200L424 219L424 238L421 240C418 243 414 244 410 242C405 239 405 237 405 210C405 184 405 181 410 179C414 177 417 178 430 182C452 190 472 201 490 216C506 230 509 232 517 228C523 226 524 219 521 213C518 207 483 179 464 168C430 145 389 135 345 136C297 138 258 153 214 187C203 196 186 210 184 214C180 220 187 230 195 230C199 230 201 229 214 218C232 203 252 191 271 184C284 179 292 177 295 179C300 181 301 184 301 212L301 236L298 240C293 244 289 244 285 240L282 237L281 219L281 201L278 201C277 202 270 205 262 208C248 215 237 223 226 233C213 244 207 248 198 250C194 250 194 251 192 257C190 260 186 268 182 274C178 280 172 291 168 298C164 305 160 312 159 313C156 316 151 316 148 313ZM370 112C405 95 406 43 371 25C356 18 340 19 326 30C321 34 313 46 311 53C308 61 308 74 311 83C319 110 346 123 370 112Z"/><path class="i-f" fill-rule="evenodd" d="M340 526C317 524 295 516 276 504C245 483 225 452 216 413C214 401 214 375 216 363C224 324 246 291 280 270C291 262 310 255 326 252C339 249 359 248 373 250C425 258 468 294 484 343C490 361 492 368 491 388C491 402 491 408 489 416C476 476 427 520 365 526C352 527 352 527 340 526ZM343 456C342 456 310 462 310 463C310 463 313 470 317 477C325 492 331 499 339 504L342 506L343 481C343 468 343 457 343 456ZM368 503C376 498 384 488 390 476C393 469 396 463 396 463C396 462 388 460 379 459L363 456L363 481C363 495 363 506 364 506C364 506 366 505 368 503ZM306 498C306 497 292 469 291 468C291 468 274 476 274 477C274 479 287 489 298 494C304 498 306 498 306 498ZM411 493C419 488 433 478 433 477C433 476 415 468 415 468C414 469 400 497 400 498C400 499 402 498 411 493ZM273 456C283 451 286 449 285 448C283 440 280 420 279 410L278 397L256 397L234 397L234 404C235 414 239 427 246 440C252 453 258 462 260 462C260 462 266 459 273 456ZM448 460C449 459 452 454 455 450C464 436 469 421 472 401L473 397L451 397L428 397L428 407C427 417 423 442 421 446C420 448 420 449 421 450C423 451 445 462 446 462C446 462 447 461 448 460ZM329 439C334 438 340 438 341 437C343 437 343 437 343 417L343 397L320 397L297 397L297 406C298 415 301 434 303 440L304 444L312 442C316 441 324 440 329 439ZM404 435C407 425 409 409 409 402L409 397L386 397L363 397L363 417L363 438L372 438C377 439 385 440 391 441C397 443 402 443 402 443C402 443 404 439 404 435ZM278 374C278 365 282 338 286 328C286 326 284 325 273 320C266 316 260 313 259 314C259 314 256 317 253 321C244 336 236 357 234 371L234 378L256 378L278 378L278 374ZM343 358L343 338L333 337C328 336 319 335 314 334C308 332 304 332 304 332C302 334 297 367 297 374L297 378L320 378L343 378L343 358ZM409 374C408 356 403 332 402 332C401 332 395 333 389 334C382 336 374 337 370 338L363 338L363 358L363 378L386 378L410 378L409 374ZM472 371C470 354 463 337 454 323C450 318 448 314 447 314C447 313 441 316 433 320L420 326L423 336C425 349 428 366 428 373L428 378L450 378L473 378L472 371ZM344 294C344 280 344 269 344 269C342 269 334 274 331 278C324 284 321 289 316 300C309 315 308 314 319 315C328 317 338 319 342 319L344 319L344 294ZM380 317C392 315 396 314 396 312C396 312 393 305 390 298C384 287 382 284 376 279C372 275 368 272 366 271L363 269L363 287C363 297 363 309 362 312L362 319L368 319C372 318 377 317 380 317ZM427 302L433 299L431 296C428 293 415 285 407 281C403 278 400 277 400 278C409 295 414 306 414 307C414 308 418 306 427 302ZM293 304C294 303 297 296 300 290C303 283 306 278 306 277C306 277 303 279 299 281C291 285 282 290 276 295L272 299L281 303C286 305 290 307 291 307C292 307 292 306 293 304Z"/></svg>',
    about: '<circle class="i-f" cx="12" cy="7.8" r="3.8"/><path class="i-l" d="M4.8 20.5c.9-4 3.8-6.2 7.2-6.2s6.3 2.2 7.2 6.2"/>',
    speaking: '<path class="i-l" d="M5.2 11.2a6.8 6.8 0 0 0 13.6 0M12 18v3M8.5 21h7"/><rect class="i-f" x="8.6" y="2.2" width="6.8" height="12" rx="3.4"/><path class="i-w" d="M10.6 6.2h2.8M10.6 9h2.8"/>',
    contact: '<rect class="i-l" x="2.5" y="6.5" width="16" height="12.5" rx="2.6"/><path class="i-l" d="m3.6 8.2 6.9 5.3 6.9-5.3"/><circle class="i-f i-ko" cx="18.6" cy="6.6" r="4"/><path class="i-wf" d="M18.6 8.7 16.9 7.1a1.05 1.05 0 0 1 1.7-1.35 1.05 1.05 0 0 1 1.7 1.35z"/>'
  };
  var NAV_GROUPS = [
    { parent: "/learn", id: "learn", label: "Learn AI", also: ["/programs"], items: [
      ["/learn", "Learn AI", "Programs for practical, everyday skills", "learn"],
      ["/workshops", "Workshops & events", "Hands-on sessions and masterclasses", "events"],
      ["/community", "Community", "Keep learning with others", "community"]
    ] },
    { parent: "/about", id: "about", label: "About", items: [
      ["/about", "About Faith Works", "Meet Faith Natividad and her story", "about"],
      ["/speaking", "Speaking & partnerships", "Book Faith for your event or brand", "speaking"],
      ["/contact", "Contact", "Tell us what you're looking for", "contact"]
    ] }
  ];
  function navGroups(nav) {
    if (!nav || $(".nav-group", nav)) return;
    var clean = function (p) { return p.replace(/\/+$/, "") || "/"; };
    var path = clean(location.pathname);
    var desktop = window.matchMedia("(min-width: 1241px)");
    var built = [], current = null;
    NAV_GROUPS.forEach(function (g) {
      var link = $$(":scope > a:not(.btn)", nav).filter(function (a) { return clean(a.pathname) === g.parent; })[0];
      if (!link) return;
      var wrap = doc.createElement("div");
      wrap.className = "nav-group";
      var btn = doc.createElement("button");
      btn.type = "button";
      btn.className = "nav-group__toggle";
      btn.setAttribute("aria-expanded", "false");
      btn.setAttribute("aria-controls", "nav-panel-" + g.id);
      btn.setAttribute("aria-label", "More in " + g.label);
      btn.innerHTML = '<svg viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg>';
      var panel = doc.createElement("div");
      panel.className = "nav-panel";
      panel.id = "nav-panel-" + g.id;
      var under = function (p) { return path === p || path.indexOf(p + "/") === 0; };
      var here = (g.also || []).some(under);
      panel.innerHTML = '<ul class="nav-panel__list" role="list">' + g.items.map(function (it) {
        var on = under(it[0]);
        if (on) here = true;
        return '<li' + (it[0] === g.parent ? ' class="nav-panel__overview"' : "") + '><a class="nav-item" href="' + it[0] + '"' + (on ? ' aria-current="page"' : "") + '>' +
          '<span class="nav-item__ico"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + NAV_ICONS[it[3]] + "</svg></span>" +
          '<span class="nav-item__text"><span class="nav-item__title">' + it[1] + '</span><span class="nav-item__desc">' + it[2] + "</span></span></a></li>";
      }).join("") + "</ul>";
      link.parentNode.insertBefore(wrap, link);
      wrap.append(link, btn, panel);
      if (here) current = link;
      built.push({ wrap: wrap, btn: btn, timer: 0 });
    });
    if (!built.length) return;
    // A sub-page lights up its parent (e.g. /speaking under About), not whatever the page itself marked.
    // The GHL global header marks its own pick on DOMContentLoaded, after this deferred file runs, so mark again then.
    function markParent() {
      if (!current) return;
      $$(":scope > a[aria-current], :scope > .nav-group > a[aria-current]", nav).forEach(function (a) { a.removeAttribute("aria-current"); });
      current.setAttribute("aria-current", "page");
    }
    markParent();
    if (doc.readyState !== "complete") {
      doc.addEventListener("DOMContentLoaded", markParent);
      window.addEventListener("load", markParent);
    }
    function set(g, open) {
      clearTimeout(g.timer);
      g.wrap.classList.toggle("is-open", open);
      g.btn.setAttribute("aria-expanded", String(open));
    }
    function closeAll(except) { built.forEach(function (g) { if (g !== except) set(g, false); }); }
    built.forEach(function (g) {
      g.wrap.addEventListener("pointerenter", function (e) {
        if (e.pointerType !== "mouse" || !desktop.matches) return;
        closeAll(g);
        set(g, true);
      });
      g.wrap.addEventListener("pointerleave", function (e) {
        if (e.pointerType !== "mouse" || !desktop.matches) return;
        clearTimeout(g.timer);
        // a short grace period, so a diagonal move toward the panel doesn't close it
        g.timer = setTimeout(function () { set(g, false); }, 160);
      });
      g.btn.addEventListener("click", function () {
        var open = !g.wrap.classList.contains("is-open");
        closeAll(g);
        set(g, open);
      });
      g.wrap.addEventListener("focusout", function (e) {
        if (desktop.matches && !g.wrap.contains(e.relatedTarget)) set(g, false);
      });
    });
    doc.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      built.forEach(function (g) {
        if (!g.wrap.classList.contains("is-open")) return;
        var inside = g.wrap.contains(doc.activeElement);
        set(g, false);
        if (inside) g.btn.focus();
      });
    });
    doc.addEventListener("click", function (e) {
      built.forEach(function (g) { if (!g.wrap.contains(e.target)) set(g, false); });
    });
    var onBp = function () { closeAll(); };
    if (desktop.addEventListener) desktop.addEventListener("change", onBp); else desktop.addListener(onBp);
  }

  var header = $(".site-header");
  var menu = $(".menu");
  var nav = $("#main-navigation");
  navGroups(nav);
  if (menu && nav) {
    var setMenu = function (open) {
      nav.classList.toggle("is-open", open);
      doc.documentElement.classList.toggle("fw-menu-open", open);
      menu.setAttribute("aria-expanded", String(open));
      menu.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    };
    menu.addEventListener("click", function () { setMenu(!nav.classList.contains("is-open")); });
    $$("a", nav).forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
    doc.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) { setMenu(false); menu.focus(); }
    });
    // Close when focus or a click leaves the open menu
    doc.addEventListener("click", function (e) {
      if (nav.classList.contains("is-open") && !nav.contains(e.target) && !menu.contains(e.target)) setMenu(false);
    });
  }
  if (header) {
    var ticking = false;
    var onScroll = function () { header.classList.toggle("is-scrolled", window.scrollY > 8); ticking = false; };
    window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
    onScroll();
  }

  /* ---- 4. Tablists ------------------------------------------------------- */
  // Roving tabindex + arrow keys; onSelect receives the index
  function tablist(list, tabs, onSelect, attr) {
    if (!list || !tabs.length) return;
    attr = attr || "aria-selected";
    function select(i, focus) {
      tabs.forEach(function (t, n) {
        var on = n === i;
        t.setAttribute(attr, String(on));
        t.tabIndex = on ? 0 : -1;
      });
      if (focus) tabs[i].focus();
      onSelect(i);
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { if (t.getAttribute(attr) !== "true") select(i); });
    });
    list.addEventListener("keydown", function (e) {
      var i = tabs.indexOf(doc.activeElement);
      if (i < 0) return;
      var next = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      select((next + tabs.length) % tabs.length, true);
    });
    return select;
  }

  // Make it concrete: three cards (the task, AI assists, you review) change together for each task
  var cards = $("#ex-panel");
  if (cards) {
    var examples = [
      { inputs: ["Your audience", "One business objective", "Approved source notes"],
        taskTitle: "Start with the right context", taskCopy: "Turn a topic into a content plan. Begin with your audience, one business objective and approved source notes.",
        draft: "Three content angles", aiTitle: "Turn notes into a first draft", aiCopy: "AI drafts three content angles from your approved source notes, ready for you to choose from.",
        out: "Content plan", output: ["Answer one audience question", "Share a practical how-to", "Tell a real example"],
        reviewTitle: "Review before it goes live", reviewCopy: "Check accuracy, voice and whether every claim is supported, then publish one angle." },
      { inputs: ["Inquiry record", "Service details", "Next action"],
        taskTitle: "Start with the inquiry", taskCopy: "Make follow-up more consistent. Begin with an approved inquiry record, your service details and the next action.",
        draft: "Next-step message", aiTitle: "Draft the next-step message", aiCopy: "AI summarizes the inquiry, notes any missing details and drafts a relevant next-step message.",
        out: "Follow-up", output: ["Inquiry summarized", "Message reviewed", "Follow-up date recorded"],
        reviewTitle: "Check it before you send", reviewCopy: "Verify contact permission, pricing and context before the message goes out." },
      { inputs: ["Approved process notes", "Frequently asked questions"],
        taskTitle: "Start with approved sources", taskCopy: "Help your team find an answer, using only approved process notes and frequently asked questions.",
        draft: "Answer with its source", aiTitle: "Draft an answer with its source", aiCopy: "AI organizes the approved material and drafts an answer with its source reference.",
        out: "Team answer", output: ["Source reference attached", "Gaps flagged to the owner", "Human escalation kept"],
        reviewTitle: "Keep a person accountable", reviewCopy: "Check source permissions and keep human escalation available." }
    ];
    var exText = { taskTitle: "#ex-task-title", taskCopy: "#ex-task-copy", draft: "#ex-draft", aiTitle: "#ex-ai-title",
      aiCopy: "#ex-ai-copy", out: "#ex-out", reviewTitle: "#ex-review-title", reviewCopy: "#ex-review-copy" };
    var exTabs = $$("[data-example]");
    tablist($(".flow__tabs"), exTabs, function (i) {
      var x = examples[i];
      cards.setAttribute("aria-labelledby", exTabs[i].id);
      swap(cards, function () {
        for (var k in exText) $(exText[k]).textContent = x[k];
        fill($("#ex-inputs"), x.inputs);
        fill($("#ex-output"), x.output);
        if (!reduceMotion) replay(cards, "is-playing");
      });
    });
  }

  // Journey: five stages, five scenes; the selected tab, its scene and its copy always change together
  var scenes = $$(".scene");
  if (scenes.length) {
    var stepTabs = $$("[data-step]");
    var journey = $("#journey");
    var current = 0;
    var fromScroll = false;
    var pinQuery = window.matchMedia("(min-width: 901px) and (min-height: 700px)");
    var pinned = function () { return !reduceMotion && pinQuery.matches; };
    // The pin holds from the section top meeting the header until its bottom meets the viewport bottom
    var headH = function () { return header ? header.offsetHeight : 0; };
    var pinRun = function () { return journey.offsetHeight - window.innerHeight + headH(); };
    // Scroll position for stage i: the middle of that stage's slice of the pinned run
    var stageTop = function (i) {
      return journey.getBoundingClientRect().top + window.scrollY - headH() + pinRun() * (i + 0.5) / scenes.length;
    };
    // Stacked layout (home journey, narrow screens): the open stage's scene sits right under its tab,
    // like an accordion, instead of below all five; wider screens keep it in its own column
    var stackQuery = window.matchMedia("(max-width: 900px)");
    var scenesBox = $("#journey.section--field .scenes");
    var stepsBox = scenesBox && $("#journey.section--field .steps");
    var introBox = scenesBox && $("#journey.section--field .journey__intro");
    var stacked = function () { return !!stepsBox && stackQuery.matches; };
    // Phones behave like a plain accordion: tap a stage to open it under its tab, tap it again to
    // close it. The page is never scrolled for the reader, with one exception: when the stage that
    // closes sat above the tapped tab and the tab would land above the header, the page jumps once,
    // instantly, so the tab sits just under the header. Nothing re-runs afterwards.
    var htmlEl = doc.documentElement;
    var showTab = function (tab) {
      var top = tab.getBoundingClientRect().top - headH() - 8;
      if (top >= 0) return;
      var y = window.pageYOffset + top, prev = htmlEl.style.scrollBehavior;
      htmlEl.style.scrollBehavior = "auto";
      window.scrollTo(window.pageXOffset, y);
      htmlEl.style.scrollBehavior = prev;
    };
    // The browser's own scroll anchoring would move the page as the scene leaves its place
    if (journey) journey.style.overflowAnchor = "none";
    var placeScenes = function (i) {
      if (!stepsBox || !introBox) return;
      if (stackQuery.matches) stepsBox.insertBefore(scenesBox, stepTabs[i].nextSibling);
      else if (scenesBox.parentNode === stepsBox) introBox.parentNode.insertBefore(scenesBox, introBox.nextSibling);
    };
    // Close the open stage (phones only): the tab shows as unselected and its scene hides.
    // Registered before the tablist's own click handler, so it sees the state before the tap.
    var collapsed = false;
    var setCollapsed = function (on) {
      collapsed = on;
      if (scenesBox) scenesBox.hidden = on;
      stepTabs[current].setAttribute("aria-selected", String(!on));
      stepTabs.forEach(function (t, n) { t.setAttribute("aria-expanded", String(!on && n === current)); });
    };
    stepTabs.forEach(function (t, i) {
      t.addEventListener("click", function (e) {
        if (stacked() && i === current && !collapsed) { e.stopImmediatePropagation(); setCollapsed(true); }
      });
    });
    var selectStep = tablist($(".steps"), stepTabs, function (i) {
      current = i;
      if (collapsed) setCollapsed(false);
      scenes.forEach(function (s, n) {
        var on = n === i;
        s.hidden = !on;
        s.classList.toggle("is-active", on);
      });
      if (stacked()) {
        placeScenes(i);
        stepTabs.forEach(function (t, n) { t.setAttribute("aria-expanded", String(n === i)); });
        showTab(stepTabs[i]);
      }
      // A click or arrow key moves the page to that stage so scrolling carries on from there
      if (!fromScroll && pinned()) window.scrollTo({ top: stageTop(i), behavior: "smooth" });
    });
    if (stepsBox) {
      placeScenes(current);
      var onStackChange = function () {
        if (collapsed) setCollapsed(false);
        placeScenes(current);
        if (stackQuery.matches) stepTabs.forEach(function (t, n) { t.setAttribute("aria-expanded", String(n === current)); });
        else stepTabs.forEach(function (t) { t.removeAttribute("aria-expanded"); });
      };
      if (stackQuery.matches) onStackChange();
      if (stackQuery.addEventListener) stackQuery.addEventListener("change", onStackChange);
      else if (stackQuery.addListener) stackQuery.addListener(onStackChange);
    }

    // Pinned on wide screens: scrolling through the section steps through the stages, no clicks needed
    if (journey && selectStep) {
      var pinTicking = false;
      var onPinScroll = function () {
        pinTicking = false;
        if (!pinned()) return;
        var p = (headH() - journey.getBoundingClientRect().top) / pinRun();
        p = Math.min(Math.max(p, 0), 0.9999);
        var i = Math.floor(p * scenes.length);
        if (i !== current) { fromScroll = true; selectStep(i); fromScroll = false; }
      };
      var setPin = function () { journey.classList.toggle("is-pinned", pinned()); onPinScroll(); };
      window.addEventListener("scroll", function () { if (!pinTicking) { pinTicking = true; requestAnimationFrame(onPinScroll); } }, { passive: true });
      if (pinQuery.addEventListener) pinQuery.addEventListener("change", setPin);
      setPin();
    }
  }

  /* ---- 5b. Programs split (home) ----------------------------------------- */
  // The program crossing a thin band at the middle of the screen becomes active, and the sticky
  // mockup shows its view. Between programs nothing is in the band, so the last one stays active:
  // no flicker, and scrolling either way lands on the right one.
  var pscene = $("[data-pscene]");
  if (pscene && "IntersectionObserver" in window) {
    var psteps = $$("[data-pstep]", pscene), pstage = $("[data-pscene-stage]", pscene);
    var pviews = pstage ? $$(".pmock__view", pstage) : [];
    var pactive = -1;
    var pset = function (i) {
      if (i === pactive) return;
      pactive = i;
      psteps.forEach(function (s, k) { s.classList.toggle("is-active", k === i); });
      pviews.forEach(function (v, k) { v.classList.toggle("is-active", k === i); });
      if (pstage) pstage.setAttribute("data-at", String(i));
    };
    pset(0);
    pscene.classList.add("is-live");
    var pio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) pset(psteps.indexOf(e.target)); });
    }, { rootMargin: "-48% 0px -48% 0px" });
    psteps.forEach(function (s) { pio.observe(s); });
  }

  /* ---- 5. Program selector (learn) --------------------------------------- */
  // Three facts per goal: who it is for, what you leave with, and the next step (the button)
  var preview = $(".fit__preview");
  if (preview) {
    var choices = [
      { name: "AI Workforce Masterclass & Accelerator", href: "/programs/ai-workforce-accelerator/", tone: "stone", kicker: "A good place to start",
        who: "Professionals, founders and team leads new to AI", dt: "You leave with", output: "A workflow plan and first prototype", cta: "View this program" },
      { name: "AI + LinkedIn B2B Growth", href: "/programs/ai-linkedin-b2b-growth/", tone: "pink", kicker: "A good place to start",
        who: "Founders, consultants and B2B professionals", dt: "You leave with", output: "A positioning statement and a reviewed content plan", cta: "View this program" },
      { name: "AI Websites & Workflow Building", href: "/programs/ai-websites-workflow-building/", tone: "yellow", kicker: "A good place to start",
        who: "Founders and professionals who want to build, not only prompt", dt: "You leave with", output: "A first landing page or lead tracker", cta: "View this program" },
      { name: "Training for your organization", href: "/business/", tone: "ink", kicker: "For your organization",
        who: "Teams and organizations", dt: "The aim", output: "Move your team from AI awareness to practical adoption", cta: "Explore corporate training" }
    ];
    var fitCta = $("#fit-cta");
    tablist($(".fit__goals"), $$("[data-goal]"), function (i) {
      var c = choices[i];
      swap(preview, function () {
        preview.setAttribute("data-tone", c.tone);
        $(".fit__kicker", preview).textContent = c.kicker;
        $("#fit-name").textContent = c.name;
        $("#fit-for").textContent = c.who;
        $("#fit-output-label").textContent = c.dt;
        $("#fit-output").textContent = c.output;
        fitCta.setAttribute("href", c.href);
        fitCta.firstChild.textContent = c.cta + " ";
      });
    }, "aria-checked");
  }

  /* ---- 5a. Workshop photo gallery (all hero showcases: loop & zoom parallax) */
  var pgalleries = $$("[data-pgallery]");
  pgalleries.forEach(function (pgallery) {
    var stage = $("figure.pgallery__stage", pgallery);
    var stageImg = stage ? $("img", stage) : null;
    var thumbs = $$(".pgallery__thumb", pgallery);
    if (!stageImg || !thumbs.length) return;

    var currentIndex = 0;
    var timer = null;
    var INTERVAL = 4400;
    var prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    thumbs.forEach(function (b, i) {
      if (b.getAttribute("aria-pressed") === "true") currentIndex = i;
    });

    function goTo(idx, isUser) {
      if (idx < 0) idx = thumbs.length - 1;
      if (idx >= thumbs.length) idx = 0;
      currentIndex = idx;
      var btn = thumbs[idx];
      thumbs.forEach(function (b, n) {
        b.setAttribute("aria-pressed", n === idx ? "true" : "false");
      });

      var tImg = btn.querySelector("img");
      var src = (tImg && tImg.getAttribute("src")) || btn.getAttribute("data-src");
      var srcset = (tImg && tImg.getAttribute("srcset")) || btn.getAttribute("data-srcset");
      var alt = btn.getAttribute("data-alt");
      var pos = btn.getAttribute("data-pos");

      // Cross-dissolve: outgoing image placed on top layer, dissolves smoothly to reveal incoming
      var prevLayer = stage.querySelector(".pgallery__dissolve-layer");
      if (prevLayer && prevLayer.parentNode) prevLayer.parentNode.removeChild(prevLayer);

      var clone = stageImg.cloneNode(true);
      clone.classList.add("pgallery__dissolve-layer");
      clone.style.zIndex = "2";
      clone.style.opacity = "1";
      clone.style.transition = reduceMotion ? "none" : "opacity 500ms cubic-bezier(0.25, 1, 0.5, 1)";
      stage.appendChild(clone);

      if (srcset) stageImg.setAttribute("srcset", srcset);
      if (src) stageImg.setAttribute("src", src);
      if (alt) stageImg.setAttribute("alt", alt);
      if (pos) stageImg.style.objectPosition = pos;

      // Restart zoom animation on new image
      stage.classList.remove("is-zooming");
      void stage.offsetWidth;
      stage.classList.add("is-zooming");

      requestAnimationFrame(function () {
        clone.style.opacity = "0";
      });

      setTimeout(function () {
        if (clone.parentNode) clone.parentNode.removeChild(clone);
      }, reduceMotion ? 0 : 520);

      if (isUser) {
        restart();
      }
    }

    function start() {
      if (prefersReduced) return;
      stop();
      timer = setInterval(function () {
        goTo(currentIndex + 1, false);
      }, INTERVAL);
    }

    function stop() {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    }

    function restart() {
      stop();
      start();
    }

    thumbs.forEach(function (btn, i) {
      btn.addEventListener("click", function () {
        goTo(i, true);
      });
    });

    pgallery.addEventListener("mouseenter", stop);
    pgallery.addEventListener("mouseleave", start);
    pgallery.addEventListener("focusin", stop);
    pgallery.addEventListener("focusout", start);

    stage.classList.add("is-zooming");
    start();
  });

  /* ---- 6. Starter kit thank-you ------------------------------------------ */
  var dl = $("[data-kit-download]");
  if (dl) {
    var cfg = (window.FW_CONFIG || {}).starterKit || {};
    var params = new URLSearchParams(location.search);
    if (cfg.downloadUrl) {
      dl.setAttribute("href", cfg.downloadUrl);
      dl.removeAttribute("aria-disabled");
      var missing = $("[data-kit-missing]");
      if (missing) missing.hidden = true;
    } else {
      dl.addEventListener("click", function (e) { e.preventDefault(); });
    }
    if (params.get("delivery") === "pending") {
      $("[data-delivery-text]").textContent = "Your starter kit is ready to download. Your email copy is on its way and may take a few minutes.";
    }
  }

  /* ---- 7. Analytics events ------------------------------------------------ */
  if (/\/start-your-ai-journey\/?$/.test(location.pathname)) track("landing_view", { offer_id: "ai-workflow-starter-kit" });
  doc.addEventListener("click", function (e) {
    var el = e.target.closest && e.target.closest("[data-track]");
    if (el) track(el.getAttribute("data-track"), { link_url: el.getAttribute("href") || "" });
  });

  /* ---- 8. Event Calendar (workshops) -------------------------------------- */
  // Draws one month from the event data the build embeds (published, visible events only).
  // Dates are the event's own calendar dates (as entered in its time zone), so they never shift.
  // Every day is a button (one tab stop: the arrow keys move between days, Page Up/Down change
  // the month). Choosing a day lists its events in the panel; "Next up" jumps to the next event.
  // A calendar put in later (GHL pages, §21) is drawn by FW_SITE.mount.
  $$("[data-fw-calendar]").forEach(calendar);
  function calendar(cal) {
    if (cal.__fwOn) return;
    cal.__fwOn = true;
    var calEvents = [];
    try { calEvents = JSON.parse($("[data-cal-data]", cal).textContent) || []; } catch (err) { calEvents = []; }
    // An event that has ended since this page was built is shown as past: its title only
    calEvents.forEach(function (ev) {
      if (ev.past || !ev.endsAt || !(Date.parse(ev.endsAt) <= Date.now())) return;
      ev.past = true;
    });
    // Each upcoming event keeps its card's colour: the cards alternate AI Yellow, Faith Pink
    // (css .events > .event:nth-child(even)); without a card on the page, by start order
    var upOrder = calEvents.filter(function (ev) { return !ev.past; }).sort(function (a, b) { return String(a.start).localeCompare(String(b.start)); });
    calEvents.forEach(function (ev) {
      if (ev.past) return;
      var card = doc.getElementById("event-" + ev.id);
      var at = card && card.parentNode && !card.classList.contains("event--past") ? Array.prototype.indexOf.call(card.parentNode.children, card) : upOrder.indexOf(ev);
      ev.pink = at % 2 === 1;
    });
    var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    var DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    var pad = function (n) { return (n < 10 ? "0" : "") + n; };
    var iso = function (y, m, d) { return y + "-" + pad(m + 1) + "-" + pad(d); };
    var noon = function (key) { return new Date(key + "T12:00:00Z"); };
    var shift = function (key, days) { var d = noon(key); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); };
    var longDate = function (key, opts) { return noon(key).toLocaleDateString("en-PH", opts || { timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: "numeric" }); };
    var todayIso = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    var byDay = {};
    calEvents.forEach(function (ev) {
      var first = String(ev.start || "").slice(0, 10), last = String(ev.end || ev.start || "").slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(first)) return;
      if (!(last >= first)) last = first;
      ev.first = first;
      var d = noon(first), guard = 0;
      while (guard++ < 62) {
        var key = d.toISOString().slice(0, 10);
        (byDay[key] = byDay[key] || []).push(ev);
        if (key >= last) break;
        d.setUTCDate(d.getUTCDate() + 1);
      }
    });
    var upcoming = calEvents.filter(function (ev) { return !ev.past && ev.first; });
    // Start on the day of the next upcoming event, or today
    var sel = upcoming[0] ? upcoming[0].first : todayIso;
    var view = { y: +sel.slice(0, 4), m: +sel.slice(5, 7) - 1 };
    var grid = $("[data-cal-grid]", cal), title = $("[data-cal-title]", cal), panel = $("[data-cal-panel]", cal), hint = $("[data-cal-hint]", cal);
    var el = function (tag, cls, text) { var n = doc.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
    var inView = function (key) { return +key.slice(0, 4) === view.y && +key.slice(5, 7) - 1 === view.m; };
    // "Today", "Tomorrow", "In 5 days", "Past event"
    var countdown = function (ev) {
      if (ev.past) return "Past event";
      var days = Math.round((noon(ev.first) - noon(todayIso)) / 86400000);
      return days <= 0 ? "Happening now" : days === 1 ? "Tomorrow" : "In " + days + " days";
    };
    // The day that takes the tab stop: the chosen day when it is in this month, else the
    // month's first event day, else the 1st.
    var focusKey = function () {
      if (inView(sel)) return sel;
      var days = new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate();
      for (var d = 1; d <= days; d++) if (byDay[iso(view.y, view.m, d)]) return iso(view.y, view.m, d);
      return iso(view.y, view.m, 1);
    };
    var draw = function (dir) {
      title.textContent = MONTHS[view.m] + " " + view.y;
      grid.textContent = "";
      DOW.forEach(function (d) { grid.appendChild(el("span", "cal__dow", d)); });
      var lead = new Date(Date.UTC(view.y, view.m, 1)).getUTCDay();
      var days = new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate();
      var cells = Math.ceil((lead + days) / 7) * 7, stop = focusKey();
      for (var i = 0; i < cells; i++) {
        var day = i - lead + 1;
        if (day < 1 || day > days) { grid.appendChild(el("span", "cal__day cal__day--out")); continue; }
        var key = iso(view.y, view.m, day), list = byDay[key] || [];
        var btn = el("button", "cal__day" + (key === todayIso ? " cal__day--today" : "") + (list.length ? " cal__day--has" : "") + (list.some(function (ev) { return !ev.past; }) && list.filter(function (ev) { return !ev.past; })[0].pink ? " cal__day--pink" : "") + (list.length && list.every(function (ev) { return ev.past; }) ? " cal__day--pastonly" : ""));
        btn.type = "button";
        btn.setAttribute("data-date", key);
        btn.setAttribute("aria-pressed", key === sel ? "true" : "false");
        btn.tabIndex = key === stop ? 0 : -1;
        btn.setAttribute("aria-label", longDate(key) + (key === todayIso ? ", today" : "") + ", " + (list.length ? list.length + (list.length === 1 ? " event" : " events") : "no events"));
        var num = el("span", "cal__num", String(day));
        num.setAttribute("aria-hidden", "true");
        btn.appendChild(num);
        if (list.length) {
          var dots = el("span", "cal__dots");
          dots.setAttribute("aria-hidden", "true");
          list.slice(0, 3).forEach(function (ev) {
            dots.appendChild(el("span", "cal__dot" + (ev.past ? " cal__dot--past" : "")));
          });
          btn.appendChild(dots);
          list.slice(0, 2).forEach(function (ev) {
            var chip = el("span", "cal__chip" + (ev.past ? " cal__chip--past" : ev.pink ? " cal__chip--pink" : ""), ev.title);
            chip.setAttribute("aria-hidden", "true");
            btn.appendChild(chip);
          });
          if (list.length > 2) { var more = el("span", "cal__more", "+" + (list.length - 2) + " more"); more.setAttribute("aria-hidden", "true"); btn.appendChild(more); }
        }
        grid.appendChild(btn);
      }
      if (dir) replay(grid, dir > 0 ? "is-turning-next" : "is-turning-prev");
    };
    // The calendar can show an event poster at its original size: an image in assets/images/events/
    // with a "<name>-cal.jpg" beside it uses that here (the card keeps <name>); without one, the card image
    var calArt = function (fig) {
      var img = fig.querySelector("img"), src = img ? img.getAttribute("src") || "" : "";
      var m = fig.hasAttribute("data-slides") ? null : src.match(/^(.*\/images\/events\/[^\/?#]+?)\.(png|jpe?g|webp)$/i);
      if (!m || /-cal$/.test(m[1])) return;
      img.removeAttribute("width"); img.removeAttribute("height");
      img.addEventListener("error", function () { img.src = src; }, { once: true });
      img.src = m[1] + "-cal.jpg";
    };
    var eventItem = function (ev, i) {
      var li = el("li", "cal__item" + (ev.past ? " cal__item--past" : ""));
      li.style.setProperty("--c", i);
      // The event card's photos (built by tools/render.mjs eventFigure), slideshow and all
      if (ev.figure) {
        var tmp = el("div");
        tmp.innerHTML = ev.figure;
        var fig = tmp.firstElementChild;
        if (fig) { fig.classList.add("cal__photo"); calArt(fig); li.appendChild(fig); if (fig.hasAttribute("data-slides")) slideshow(fig); }
      }
      // A past event: its photos, "Past event" and its title only, without details or a link
      if (ev.past) {
        li.appendChild(el("span", "cal__count cal__count--past", countdown(ev)));
        li.appendChild(el("h4", "", ev.title));
        return li;
      }
      li.appendChild(el("span", "cal__count" + (ev.past ? " cal__count--past" : ev.pink ? " cal__count--pink" : ""), countdown(ev)));
      li.appendChild(el("h4", "", ev.title));
      if (ev.summary) li.appendChild(el("p", "", ev.summary));
      var meta = el("p", "cal__meta");
      if (ev.time) meta.appendChild(el("span", "cal__tag cal__tag--time", ev.time));
      if (ev.location) meta.appendChild(el("span", "cal__tag cal__tag--place", ev.location));
      if (meta.childNodes.length) li.appendChild(meta);
      var a = el("a", "btn" + (ev.cta ? "" : " btn--light"), ev.cta || "Event details");
      a.href = ev.url;
      if (ev.cta) a.setAttribute("data-track", "registration_start");
      if (ev.cta) {
        var arrow = el("span", "btn__arrow", "↗");
        arrow.setAttribute("aria-hidden", "true");
        a.appendChild(doc.createTextNode(" "));
        a.appendChild(arrow);
      }
      if (ev.external) {
        a.target = "_blank"; a.rel = "noopener";
        a.appendChild(el("span", "sr-only", " (opens in a new tab)"));
      }
      li.appendChild(a);
      return li;
    };
    var drawPanel = function () {
      panel.textContent = "";
      var list = byDay[sel] || [];
      panel.appendChild(el("p", "cal__kicker", sel === todayIso ? "Today" : "Selected day"));
      panel.appendChild(el("h4", "cal__date", longDate(sel)));
      if (list.length) {
        var ul = el("ul", "cal__items");
        list.forEach(function (ev, i) { ul.appendChild(eventItem(ev, 0)); });
        panel.appendChild(ul);
        // Two or more events on the day: one at a time, with previous / next buttons and "Event 1 of 2"
        if (list.length > 1) {
          var items = Array.prototype.slice.call(ul.children), at = 0;
          ul.classList.add("cal__items--paged");
          var pager = el("div", "cal__pager");
          var count = el("span", "cal__pager-count");
          count.setAttribute("aria-live", "polite");
          var navBtn = function (label, glyph, step) {
            var b = el("button", "cal__nav");
            b.type = "button";
            b.setAttribute("aria-label", label);
            var g = el("span", "", glyph);
            g.setAttribute("aria-hidden", "true");
            b.appendChild(g);
            b.addEventListener("click", function () { show(at + step); });
            return b;
          };
          var prevBtn = navBtn("Previous event", "‹", -1), nextBtn = navBtn("Next event", "›", 1);
          var show = function (n) {
            at = (n + items.length) % items.length;
            items.forEach(function (li, i) { li.hidden = i !== at; });
            count.textContent = "Event " + (at + 1) + " of " + items.length;
          };
          pager.appendChild(prevBtn);
          pager.appendChild(count);
          pager.appendChild(nextBtn);
          panel.insertBefore(pager, ul);
          show(0);
        }
      } else {
        panel.appendChild(el("p", "cal__none", calEvents.length ? "Nothing is scheduled on this day." : "No events are scheduled yet. New dates appear here as soon as they are confirmed."));
      }
      // Next up: the next event after the chosen day (or after today, whichever is later); not shown
      // when the chosen day has an event of its own
      var from = sel > todayIso ? sel : todayIso;
      var next = upcoming.filter(function (ev) { return ev.first > from || (ev.first === from && from !== sel); })[0];
      if (next && !list.length) {
        panel.appendChild(el("p", "cal__kicker", "Next up"));
        // A white card: the event's first photo, its countdown, its title as a heading and its date
        var jump = el("button", "cal__next");
        jump.type = "button";
        if (next.figure) {
          var tmpNext = el("div");
          tmpNext.innerHTML = next.figure;
          var img = tmpNext.querySelector("img");
          if (img) { var media = el("span", "cal__next-media"); img.removeAttribute("loading"); img.alt = ""; media.appendChild(img); jump.appendChild(media); }
        }
        var body = el("span", "cal__next-body");
        body.appendChild(el("span", "cal__count" + (next.pink ? " cal__count--pink" : ""), countdown(next)));
        body.appendChild(el("span", "cal__next-title", next.title));
        body.appendChild(el("span", "cal__next-date", longDate(next.first)));
        jump.appendChild(body);
        jump.addEventListener("click", function () { select(next.first, true); });
        panel.appendChild(jump);
      } else if (!list.length && !upcoming.length) {
        var notify = el("a", "text-link", "Get notified about new dates");
        notify.href = "#notify";
        panel.appendChild(notify);
      }
    };
    var select = function (key, focus) {
      var dir = 0;
      if (!inView(key)) {
        dir = key > iso(view.y, view.m, 1) ? 1 : -1;
        view = { y: +key.slice(0, 4), m: +key.slice(5, 7) - 1 };
      }
      sel = key;
      draw(dir);
      drawPanel();
      if (focus) { var b = $('[data-date="' + key + '"]', grid); if (b) b.focus(); }
    };
    var turn = function (dir) {
      view.m += dir;
      if (view.m < 0) { view.m = 11; view.y--; } else if (view.m > 11) { view.m = 0; view.y++; }
      draw(dir);
    };
    grid.addEventListener("click", function (e) {
      var b = e.target.closest("[data-date]");
      if (b) select(b.getAttribute("data-date"), true);
    });
    grid.addEventListener("keydown", function (e) {
      var b = e.target.closest("[data-date]");
      if (!b) return;
      var key = b.getAttribute("data-date"), dow = noon(key).getUTCDay(), to = null;
      var moves = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -dow, End: 6 - dow };
      if (e.key in moves) to = shift(key, moves[e.key]);
      else if (e.key === "PageUp" || e.key === "PageDown") {
        var d = noon(key), m = d.getUTCMonth() + (e.key === "PageUp" ? -1 : 1);
        var y = d.getUTCFullYear() + Math.floor(m / 12); m = (m + 12) % 12;
        to = iso(y, m, Math.min(d.getUTCDate(), new Date(Date.UTC(y, m + 1, 0)).getUTCDate()));
      }
      if (!to) return;
      e.preventDefault();
      if (inView(to)) {
        b.tabIndex = -1;
        var t = $('[data-date="' + to + '"]', grid);
        t.tabIndex = 0;
        t.focus();
      } else {
        view = { y: +to.slice(0, 4), m: +to.slice(5, 7) - 1 };
        var keep = sel;
        sel = to; draw(to > key ? 1 : -1); sel = keep; // the tab stop lands on the target day
        $$("[data-date]", grid).forEach(function (n) { n.setAttribute("aria-pressed", n.getAttribute("data-date") === sel ? "true" : "false"); });
        $('[data-date="' + to + '"]', grid).focus();
      }
    });
    grid.addEventListener("focusin", function () { if (hint) hint.hidden = false; });
    $("[data-cal-prev]", cal).addEventListener("click", function () { turn(-1); });
    $("[data-cal-next]", cal).addEventListener("click", function () { turn(1); });
    $("[data-cal-today]", cal).addEventListener("click", function () { select(todayIso); });
    draw();
    drawPanel();
  }

  /* ---- 9. Testimonial photos ---------------------------------------------- */
  // A photo that cannot load is removed, so a card never shows a broken image.
  function quotePhotos(root) {
    $$(".quote__photo", root).forEach(function (img) {
      var drop = function () { img.remove(); };
      if (img.complete && img.naturalWidth === 0) drop(); else img.addEventListener("error", drop);
    });
  }
  quotePhotos();

  /* ---- 10. Hero: node web wires ------------------------------------------ */
  // The home hero's node web (css/style.css, 5. Home: hero) runs the full width of the hero. One set
  // of branch shapes drives both the node positions and the lines, so the lines always pass through
  // their nodes. Left x values are fractions of the space between the edge and the left junction;
  // right x values, of the space between the right junction and the far edge; y values, of the web's
  // height. Lines are straight runs with softly rounded corners, each in its own weight and brand
  // colour (Pink, Yellow or Charcoal), drawn in one SVG across the hero and redrawn on resize. A twin
  // path carries the travelling signal, which CSS animates under .motion only.
  var hero = $(".hero");
  var web = hero && $(".hweb", hero);
  var hub = web && $(".hweb__hub", web);
  if (web && hub && window.SVGElement) {
    var NS = "http://www.w3.org/2000/svg";
    var TONES = ["239 172 186", "251 197 34", "26 26 26", "251 197 34", "239 172 186", "26 26 26", "251 197 34", "239 172 186"];
    var WEIGHTS = [1.75, 1.25, 1.5, 1, 2, 1.25, 1.5, 1];
    // [x, y] points from the edge inward; "J" is the junction. Nodes: [key, x, y] on those lines.
    var LEFT = [
      { pts: [[0, 0.14], [0.66, 0.14], [0.84, 0.3], "J"], nodes: [["a", 0.36, 0.14], ["b", 0.84, 0.3]] },
      { pts: [[0, 0.5], "J"], nodes: [["c", 0.22, 0.5], ["d", 0.56, 0.5]] },
      { pts: [[0, 0.86], [0.66, 0.86], [0.84, 0.7], "J"], nodes: [["e", 0.84, 0.7], ["f", 0.36, 0.86]] }
    ];
    var RIGHT = [0.12, 0.37, 0.63, 0.88].map(function (y, i) {
      return { pts: ["S", [0.22, 0.5], [0.22, y], [1, y]], nodes: [["ghij".charAt(i), 0.6, y]] };
    });
    var svg = doc.createElementNS(NS, "svg");
    svg.setAttribute("class", "hero__wires");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    web.insertBefore(svg, web.firstChild);
    var el = function (name, attrs) {
      var n = doc.createElementNS(NS, name);
      for (var k in attrs) n.setAttribute(k, attrs[k]);
      return n;
    };
    var f = function (n) { return n.toFixed(1); };
    // a polyline with its corners rounded (radius r, or less where a segment is short)
    var rounded = function (pts, r) {
      var d = "M" + f(pts[0][0]) + " " + f(pts[0][1]);
      for (var i = 1; i < pts.length - 1; i++) {
        var p = pts[i - 1], c = pts[i], q = pts[i + 1];
        var l1 = Math.hypot(c[0] - p[0], c[1] - p[1]), l2 = Math.hypot(q[0] - c[0], q[1] - c[1]);
        var k = Math.min(r, l1 / 2, l2 / 2);
        var a = [c[0] - (c[0] - p[0]) / l1 * k, c[1] - (c[1] - p[1]) / l1 * k];
        var b = [c[0] + (q[0] - c[0]) / l2 * k, c[1] + (q[1] - c[1]) / l2 * k];
        d += "L" + f(a[0]) + " " + f(a[1]) + "Q" + f(c[0]) + " " + f(c[1]) + " " + f(b[0]) + " " + f(b[1]);
      }
      var z = pts[pts.length - 1];
      return d + "L" + f(z[0]) + " " + f(z[1]);
    };
    var drawWires = function () {
      var W = web.clientWidth, H = web.clientHeight;
      if (!W) return;
      var hubW = hub.offsetWidth, cy = H / 2;
      // phones: the two tools on the middle branch spread apart so the small dots never touch
      var PHONE_X = { c: 0.3, d: 0.73 };
      var reach = Math.max(W < 640 ? 10 : 28, Math.min(84, W * 0.05)); // phones: junctions sit close to the chat, leaving room for the logos
      var jx = W / 2 - hubW / 2 - 14 - reach, sx = W / 2 + hubW / 2 + 14 + reach;
      var L = function (pt) { return pt === "J" ? [jx, cy] : [pt[0] * jx, pt[1] * H]; };
      var R = function (pt) { return pt === "S" ? [sx, cy] : [sx + pt[0] * (W - sx), pt[1] * H]; };
      var defs = el("defs", {});
      var paths = [];
      var n = 0;
      var line = function (pts, inward) {
        var i = n++, tone = TONES[i % TONES.length], ink = tone === "26 26 26", w = WEIGHTS[i % WEIGHTS.length];
        var a = pts[0], z = pts[pts.length - 1], d = rounded(pts, 22);
        var grad = el("linearGradient", { id: "hweb-g" + i, gradientUnits: "userSpaceOnUse", x1: a[0], y1: a[1], x2: z[0], y2: z[1] });
        grad.appendChild(el("stop", { offset: "0", "stop-color": "rgb(" + tone + " / " + (ink ? (inward ? 0.14 : 0.38) : (inward ? 0.45 : 0.95)) + ")" }));
        grad.appendChild(el("stop", { offset: "1", "stop-color": "rgb(" + tone + " / " + (ink ? (inward ? 0.38 : 0.14) : (inward ? 0.95 : 0.45)) + ")" }));
        defs.appendChild(grad);
        paths.push(el("path", { class: "hweb__wire", d: d, stroke: "url(#hweb-g" + i + ")", "stroke-width": w }));
        paths.push(el("path", { class: "hweb__pulse", d: d, pathLength: "1", stroke: "rgb(" + (ink ? "239 172 186" : tone) + ")",
          "stroke-width": w + 1.25, style: "--delay:" + (1.6 + i * 0.7).toFixed(1) + "s" }));
        return tone;
      };
      var place = function (key, xy, tone) {
        var node = $(".hweb__node[data-k='" + key + "']", web);
        if (!node) return;
        node.style.left = f(xy[0]) + "px";
        node.style.top = f(xy[1]) + "px";
        var dot = $(".hweb__dot", node), ink = tone === "26 26 26";
        // the node glows softly in its line's colour (css: .hweb__dot --glow)
        dot.style.setProperty("--glow", tone);
        dot.style.setProperty("--glow-a", ink ? "0.08" : "0.22");
        dot.style.setProperty("--edge-a", ink ? "0.16" : "0.6");
      };
      LEFT.forEach(function (b) {
        var tone = line(b.pts.map(L), true);
        b.nodes.forEach(function (nd) { place(nd[0], L([W < 640 && PHONE_X[nd[0]] || nd[1], nd[2]]), tone); });
      });
      line([[jx, cy], [W / 2 - hubW / 2 - 12, cy]], true);
      line([[W / 2 + hubW / 2 + 12, cy], [sx, cy]], false);
      RIGHT.forEach(function (b) {
        var tone = line(b.pts.map(R), false);
        b.nodes.forEach(function (nd) { place(nd[0], R([nd[1], nd[2]]), tone); });
      });
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      svg.appendChild(defs);
      paths.forEach(function (p) { svg.appendChild(p); });
      svg.appendChild(el("circle", { class: "hweb__junction", cx: jx, cy: cy, r: 6, fill: "rgb(26 26 26)" }));
      svg.appendChild(el("circle", { class: "hweb__junction", cx: sx, cy: cy, r: 6, fill: "rgb(26 26 26)" }));
    };
    var queued = 0;
    var redraw = function () { if (!queued) queued = requestAnimationFrame(function () { queued = 0; drawWires(); }); };
    drawWires();
    if ("ResizeObserver" in window) new ResizeObserver(redraw).observe(web);
    else window.addEventListener("resize", redraw, { passive: true });
  }

  /* ---- 11. Logo strip pause ----------------------------------------------- */
  // The "Trusted by" strip loops in CSS (css/style.css §10b); this only reveals its Pause/Play
  // button, so the motion can be stopped without hovering. Reduced motion: the strip is still.
  $$("[data-logo-toggle]").forEach(function (btn) {
    var box = btn.closest(".trusted");
    if (!box || reduceMotion) return;
    btn.hidden = false;
    btn.addEventListener("click", function () {
      var paused = box.classList.toggle("is-paused");
      btn.setAttribute("aria-pressed", String(paused));
    });
  });

  /* ---- 12. Testimonial carousel -------------------------------------------- */
  // A stack of cards. The active card lies on top and the next two are tucked behind it, turned a
  // little, their edges showing below; the rest wait out of sight at the back. Each card's place in
  // the pile is data-depth (0 on top, 1, 2, then "far"); the CSS sets the look and glides between
  // places. Moving on, the top card swings out to the right and slips to the back of the pile;
  // moving back, the card from the back swings in from the right onto the top (the .is-out and
  // .is-in keyframes). The stack moves on by itself every few seconds, and pauses while it is
  // hovered, focused, dragged, off screen or in a background tab; the buttons, dragging the top card
  // off and the arrow keys flip through it, and any of them starts the wait again. Reduced motion: no autoplay,
  // and cards change place without the swing. Without JS: the scroll-snap row.
  $$("[data-carousel]").forEach(carousel);
  function carousel(box) {
    if (box.__fwOn) return;
    box.__fwOn = true;
    var track = $(".voices__track", box);
    var slides = $$("[data-slide]", box);
    var n = slides.length;
    if (!track || n < 2) return;
    var count = $("[data-carousel-count]", box);
    var DWELL = 6500, i = 0, timer = 0;
    var hold = { hover: false, focus: false, away: true, hidden: doc.hidden, drag: false };
    var wrap = function (x) { return ((x % n) + n) % n; };
    var held = function () { for (var key in hold) if (hold[key]) return true; return false; };

    var paint = function () {
      slides.forEach(function (s, j) {
        var d = wrap(j - i);
        s.setAttribute("data-depth", d < 3 ? String(d) : "far");
        s.style.zIndex = String(n - d);
        s.classList.toggle("is-active", d === 0);
        s.setAttribute("aria-hidden", String(d !== 0));
      });
      if (count) count.textContent = (i + 1) + " / " + n;
    };
    var schedule = function () {
      clearTimeout(timer);
      if (!box.isConnected) return; // replaced by newer cards (§21): this stack stops for good
      if (!reduceMotion && !held()) timer = setTimeout(function () { go(1); }, DWELL);
    };
    var pause = function (key, on) {
      if (hold[key] === on) return;
      hold[key] = on;
      schedule();
    };
    // One card on (dir 1) or back (dir -1). The card that swings is the one leaving the top going
    // forward, or the one arriving on top going back.
    var go = function (dir, thrown) {
      var leaving = slides[i];
      i = wrap(i + dir);
      if (!reduceMotion && !thrown) {
        var card = dir > 0 ? leaving : slides[i];
        slides.forEach(function (s) { s.classList.remove("is-out", "is-in"); });
        void card.offsetWidth; // restart the swing if the same card swings twice in a row
        card.classList.add(dir > 0 ? "is-out" : "is-in");
      }
      paint();
      schedule();
    };
    slides.forEach(function (s) {
      s.addEventListener("animationend", function () { s.classList.remove("is-out", "is-in"); });
    });

    var prev = $("[data-carousel-prev]", box), next = $("[data-carousel-next]", box);
    if (prev) prev.addEventListener("click", function () { go(-1); });
    if (next) next.addEventListener("click", function () { go(1); });
    track.addEventListener("keydown", function (e) {
      var dir = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (!dir) return;
      e.preventDefault();
      go(dir);
    });
    // Drag: the top card follows the pointer, turning a little as it goes, and the cards under it
    // rise toward their next places as it moves aside, the next quote fading up on the card below.
    // Let go past a quarter of the card's width (or with a quick flick) and it is thrown off that
    // side, still showing its words, fading as it goes, and then turns up at the back of the pile;
    // let go short of that and everything settles back. The track has touch-action: pan-y, so a
    // vertical swipe still scrolls the page (pointercancel).
    // Each place in the pile as [x as a share of the card's width, y px, turn deg, scale, opacity]:
    // the same values as the data-depth rules in css/style.css.
    var POSE = [[0, 0, 0, 1, 1], [-0.015, 26, -1.8, 0.96, 1], [0.015, 48, 1.6, 0.92, 1], [0, 60, 0, 0.88, 0]];
    var drag = null, flying = null;
    var mix = function (a, b, p) { return a + (b - a) * p; };
    // The cards under the top one, as [card, its place now]: up to three of them.
    var under = function () {
      var list = [];
      for (var k = 1; k < Math.min(4, n); k++) list.push([slides[wrap(i + k)], k]);
      return list;
    };
    var unstyle = function (s) {
      ["transition", "transform", "opacity", "visibility", "--reveal"].forEach(function (p) { s.style.removeProperty(p); });
    };
    var land = function () { // the thrown card, now out of sight, joins the back of the pile
      if (!flying) return;
      var s = flying.card;
      clearTimeout(flying.timer);
      flying = null;
      s.style.transition = "none";
      s.style.removeProperty("transform");
      s.style.removeProperty("--reveal");
      paint();
      void s.offsetWidth;
      unstyle(s); // fades in where it now sits
    };
    var release = function (e, cancel) {
      if (!drag || e.pointerId !== drag.id) return;
      var card = drag.card, rest = drag.rest, dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      var w = card.offsetWidth || 1, fast = Math.abs(e.clientX - drag.sx) / Math.max(1, e.timeStamp - drag.st) > 0.5;
      var moved = drag.moved;
      drag = null;
      track.classList.remove("is-dragging");
      pause("drag", false);
      if (!moved) return;
      rest.forEach(function (r) { unstyle(r[0]); }); // they glide on, or back, from where the drag left them
      if (cancel || !(Math.abs(dx) > w / 4 || (fast && Math.abs(dx) > 30))) { unstyle(card); return; }
      if (reduceMotion) { unstyle(card); go(1, true); return; }
      var side = dx < 0 ? -1 : 1;
      go(1, true);
      card.style.zIndex = String(n + 1);
      card.style.setProperty("--reveal", "1");
      card.style.visibility = "visible";
      card.style.transition = "transform 0.5s var(--ease-out), opacity 0.4s ease-in 0.1s";
      card.style.transform = "translate(" + side * (w * 0.9 + Math.abs(dx) * 0.4) + "px, " + (dy * 0.2 + 40) + "px) rotate(" + side * 16 + "deg)";
      card.style.opacity = "0";
      flying = { card: card, timer: setTimeout(land, 500) };
    };
    track.addEventListener("pointerdown", function (e) {
      if (drag || (e.pointerType === "mouse" && e.button !== 0)) return;
      land();
      var card = slides[i];
      if (!card.contains(e.target)) return;
      card.classList.remove("is-out", "is-in");
      drag = { id: e.pointerId, card: card, x: e.clientX, y: e.clientY, sx: e.clientX, st: e.timeStamp, moved: false, rest: [] };
    });
    track.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y, w = drag.card.offsetWidth || 1;
      if (!drag.moved) {
        if (Math.abs(dx) < 6) return;
        drag.moved = true;
        track.setPointerCapture(e.pointerId);
        track.classList.add("is-dragging");
        pause("drag", true);
        drag.rest = under();
        drag.card.style.transition = "none";
        drag.rest.forEach(function (r) {
          r[0].classList.remove("is-out", "is-in");
          r[0].style.transition = "none";
          r[0].style.visibility = "visible";
        });
      }
      if (e.timeStamp - drag.st > 80) { drag.sx = e.clientX; drag.st = e.timeStamp; } // flick speed: last ~80ms
      drag.card.style.transform = "translate(" + dx + "px, " + dy * 0.2 + "px) rotate(" + dx / w * 12 + "deg)";
      var p = Math.min(1, Math.abs(dx) / (w * 0.5));
      drag.rest.forEach(function (r) {
        var a = POSE[r[1]], b = POSE[r[1] - 1], s = r[0];
        s.style.transform = "translate(" + mix(a[0], b[0], p) * w + "px, " + mix(a[1], b[1], p) + "px) rotate(" + mix(a[2], b[2], p) + "deg) scale(" + mix(a[3], b[3], p) + ")";
        s.style.opacity = String(mix(a[4], b[4], p));
        if (r[1] === 1) s.style.setProperty("--reveal", String(p));
      });
    });
    track.addEventListener("pointerup", function (e) { release(e, false); });
    track.addEventListener("pointercancel", function (e) { release(e, true); });
    track.addEventListener("dragstart", function (e) { e.preventDefault(); });

    box.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") pause("hover", true); });
    box.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") pause("hover", false); });
    box.addEventListener("focusin", function () { pause("focus", true); });
    box.addEventListener("focusout", function (e) { if (!box.contains(e.relatedTarget)) pause("focus", false); });
    doc.addEventListener("visibilitychange", function () { pause("hidden", doc.hidden); });
    new IntersectionObserver(function (entries) { pause("away", !entries[0].isIntersecting); }, { threshold: 0.35 }).observe(box);

    box.classList.add("is-ready", "is-stack");
    paint();
  }

  /* ---- 13. Video (click to load) and booking ------------------------------- */
  // Nothing from YouTube, Vimeo or Calendly loads until the visitor asks for it.
  $$("[data-video-embed]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var frame = doc.createElement("iframe");
      frame.src = btn.getAttribute("data-video-embed");
      frame.title = btn.getAttribute("data-video-title") || "Video";
      frame.allow = "autoplay; fullscreen; picture-in-picture";
      frame.allowFullscreen = true;
      frame.loading = "lazy";
      frame.className = "video__frame";
      btn.replaceWith(frame);
      track("video_play", { video: frame.src });
    });
  });
  $$("[data-booking]").forEach(function (link) {
    var dialog = doc.getElementById(link.getAttribute("aria-controls"));
    if (!dialog || typeof dialog.showModal !== "function") return; // the plain link still works
    link.addEventListener("click", function (e) {
      e.preventDefault();
      var slot = $("[data-booking-slot]", dialog);
      if (slot && !slot.firstChild) {
        var frame = doc.createElement("iframe");
        frame.src = link.getAttribute("data-booking");
        frame.title = "Book a call with Faith Works";
        frame.className = "booking__frame";
        slot.appendChild(frame);
      }
      dialog.showModal();
      track("booking_open", { link_url: link.getAttribute("href") });
    });
    $$("[data-booking-close]", dialog).forEach(function (b) { b.addEventListener("click", function () { dialog.close(); }); });
    dialog.addEventListener("click", function (e) { if (e.target === dialog) dialog.close(); });
  });

  /* ---- 14. Article contents ----------------------------------------------- */
  // The sidebar built from the article's headings (tools/render.mjs withToc): marks the section
  // being read and fills a reading-progress line. On narrower screens the list starts folded.
  var toc = $("[data-toc]");
  if (toc) {
    var tocLinks = $$(".toc__link", toc);
    var tocHeads = tocLinks.map(function (a) { return doc.getElementById(decodeURIComponent(a.hash.slice(1))); });
    var tocBar = $("[data-toc-progress]", toc), tocBody = $(".article__body");
    var narrow = window.matchMedia("(max-width: 1024px)");
    if (narrow.matches) toc.open = false;
    var keepOpen = function (e) { if (!e.matches) toc.open = true; };
    if (narrow.addEventListener) narrow.addEventListener("change", keepOpen); else if (narrow.addListener) narrow.addListener(keepOpen);
    var tocTicking = false;
    var tocUpdate = function () {
      tocTicking = false;
      var line = Math.min(window.innerHeight * 0.3, 200), active = -1;
      tocHeads.forEach(function (h, i) { if (h && h.getBoundingClientRect().top <= line) active = i; });
      tocLinks.forEach(function (a, i) {
        a.classList.toggle("is-active", i === active);
        if (i === active) a.setAttribute("aria-current", "location"); else a.removeAttribute("aria-current");
      });
      if (tocBar && tocBody) {
        var r = tocBody.getBoundingClientRect(), span = r.height - window.innerHeight * 0.6;
        tocBar.parentNode.style.setProperty("--read", Math.max(0, Math.min(1, span > 0 ? -r.top / span : 1)).toFixed(3));
      }
    };
    var tocQueue = function () { if (!tocTicking) { tocTicking = true; requestAnimationFrame(tocUpdate); } };
    window.addEventListener("scroll", tocQueue, { passive: true });
    window.addEventListener("resize", tocQueue);
    tocLinks.forEach(function (a) {
      a.addEventListener("click", function () { if (narrow.matches) toc.open = false; });
    });
    tocUpdate();
  }

  /* ---- 15. Resource search and type filters (resources) ------------------- */
  // The search box and chips stay hidden without JS, so every resource is listed. A card shows
  // when it has the chosen type and every word typed appears in its title, summary or labels.
  // Also set up again when js/fw-live.js swaps in the live cards on the GHL Resources page (§21).
  // Pages of cards only where a section asks for them (data-rcards-per-page, the GHL Resources
  // page) with a [data-rcards-pager] in it: the wide featured card is extra on page 1, so the
  // rows below it stay full.
  var rArrow = function (d) { return '<svg class="rcards__arrow" viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="' + d + '"/></svg>'; };
  var rPageList = function (n, cur) { // 1 … 4 5 6 … 12 once there are more than seven pages
    if (n <= 7) return Array.apply(null, Array(n)).map(function (_, i) { return i + 1; });
    var out = [1], from = Math.max(2, Math.min(cur - 1, n - 4)), to = Math.min(n - 1, Math.max(cur + 1, 5));
    if (from > 2) out.push(0);
    for (var p = from; p <= to; p++) out.push(p);
    if (to < n - 1) out.push(0);
    out.push(n);
    return out;
  };
  var resourceFilters = function (root) {
    var rTools = $("[data-rcards-tools]", root);
    if (!rTools || rTools.hasAttribute("data-fw-on")) return;
    rTools.setAttribute("data-fw-on", "");
    var rCards = $$("[data-rcards-list] > li", root), rNone = $("[data-rcards-none]", root), rSearch = $("[data-rcards-search]", rTools);
    var rChips = $$("[data-type]", rTools), rType = "", rTimer, rPage = 1;
    var rHost = rTools.closest("[data-rcards-per-page]"), rPer = rHost ? parseInt(rHost.getAttribute("data-rcards-per-page"), 10) || 0 : 0;
    var rPager = rPer ? $("[data-rcards-pager]", rHost) : null;
    rTools.hidden = false;
    var rApply = function (scrollUp) {
      var words = rSearch.value.toLowerCase().split(/\s+/).filter(Boolean);
      var matches = rCards.filter(function (card) {
        var text = card.getAttribute("data-search") || "";
        // data-type lists every chip the card is under (a guide with a download is also a playbook)
        return (!rType || (" " + card.getAttribute("data-type") + " ").indexOf(" " + rType + " ") >= 0) && words.every(function (w) { return text.indexOf(w) >= 0; });
      });
      var shown = matches;
      if (rPager) {
        var pages = Math.max(1, Math.ceil(matches.filter(function (c) { return !c.classList.contains("rcard--lead"); }).length / rPer)), i = 0;
        rPage = Math.min(Math.max(1, rPage), pages);
        shown = matches.filter(function (c) { return c.classList.contains("rcard--lead") ? rPage === 1 : Math.ceil(++i / rPer) === rPage; });
        rPager.hidden = pages < 2;
        rPager.innerHTML = pages < 2 ? "" :
          '<button type="button" class="rcards__step" data-page="' + (rPage - 1) + '"' + (rPage === 1 ? " disabled" : "") + ">" + rArrow("M16 10H4M9 5l-5 5 5 5") + "<span>Previous</span></button>" +
          '<ol class="rcards__pages">' + rPageList(pages, rPage).map(function (p) {
            return p ? '<li><button type="button" class="rcards__page" data-page="' + p + '" aria-label="Page ' + p + '"' + (p === rPage ? ' aria-current="page"' : "") + ">" + p + "</button></li>" : '<li class="rcards__gap" aria-hidden="true">…</li>';
          }).join("") + "</ol>" +
          '<button type="button" class="rcards__step" data-page="' + (rPage + 1) + '"' + (rPage === pages ? " disabled" : "") + "><span>Next</span>" + rArrow("M4 10h12M11 5l5 5-5 5") + "</button>";
      }
      rCards.forEach(function (card) { card.hidden = shown.indexOf(card) < 0; });
      if (rNone) rNone.hidden = matches.length > 0;
      if (scrollUp) { // back to the search box and chips, below the sticky header
        var top = rTools.getBoundingClientRect().top - (parseFloat(getComputedStyle(doc.documentElement).getPropertyValue("--header-h")) || 80) - 24;
        if (top < 0) window.scrollTo({ top: window.pageYOffset + top, behavior: "smooth" });
      }
    };
    // onclick, not a listener: the pager stays when the cards are swapped in again
    if (rPager) rPager.onclick = function (e) {
      var b = e.target.closest("[data-page]");
      if (!b || b.disabled || b.hasAttribute("aria-current")) return;
      rPage = +b.getAttribute("data-page");
      rApply(true);
      var cur = $("[aria-current]", rPager);
      if (cur) cur.focus({ preventScroll: true });
    };
    rApply();
    rChips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        rType = chip.getAttribute("data-type");
        rPage = 1;
        rChips.forEach(function (c) { c.setAttribute("aria-pressed", c === chip ? "true" : "false"); });
        rApply();
        track("resource_filter", { type: rType || "all" });
      });
    });
    rSearch.addEventListener("input", function () {
      rPage = 1;
      rApply();
      clearTimeout(rTimer);
      // One event per pause in typing; the words themselves are never sent
      rTimer = setTimeout(function () { if (rSearch.value.trim()) track("resource_search", {}); }, 1200);
    });
  };
  resourceFilters(doc);

  /* ---- 16. Share this (articles) ------------------------------------------ */
  // Facebook and LinkedIn are plain links. Instagram has no share link: phones get the share
  // sheet, other browsers copy the link with a note to paste it into Instagram.
  var shareBar = $("[data-share-bar]");
  if (shareBar) {
    var shareUrl = shareBar.getAttribute("data-url"), shareTitle = shareBar.getAttribute("data-title");
    var shareNote = $("[data-share-note]", shareBar), shareTimer;
    var say = function (text) {
      shareNote.textContent = text;
      clearTimeout(shareTimer);
      shareTimer = setTimeout(function () { shareNote.textContent = ""; }, 4000);
    };
    var copyLink = function (done) {
      var ok = function () { say(done); };
      var fail = function () { say("Copy this link: " + shareUrl); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(shareUrl).then(ok, fail);
      else fail();
    };
    $$("[data-share]", shareBar).forEach(function (el) {
      var net = el.getAttribute("data-share");
      el.addEventListener("click", function (e) {
        track("share_click", { network: net });
        if (net === "copy") copyLink("Link copied.");
        else if (net === "instagram") {
          if (navigator.share && window.matchMedia("(pointer: coarse)").matches) navigator.share({ title: shareTitle, url: shareUrl }).catch(function () {});
          else copyLink("Link copied. Paste it into your Instagram story or bio.");
        } else if (net === "facebook" || net === "linkedin") {
          // A small share window; the link still works if pop-ups are blocked
          var w = window.open(el.href, "fw-share", "width=600,height=640");
          if (w) { w.opener = null; e.preventDefault(); }
        }
      });
    });
  }

  /* ---- 16b. Stat reveals --------------------------------------------------- */
  // For Professionals record cards: hover and keyboard focus reveal each card's link or flags in
  // CSS; a tap (touch has no hover) toggles one card open, and a tap elsewhere closes it.
  var stats = $$("[data-stat]");
  stats.forEach(function (card) {
    card.addEventListener("click", function (e) {
      if (e.target.closest("a")) return;
      var open = !card.classList.contains("is-open");
      stats.forEach(function (c) { c.classList.remove("is-open"); });
      card.classList.toggle("is-open", open);
    });
  });
  if (stats.length) {
    doc.addEventListener("click", function (e) {
      if (!e.target.closest("[data-stat]")) stats.forEach(function (c) { c.classList.remove("is-open"); });
    });
  }

  /* ---- 17. Card pager ------------------------------------------------------ */
  // A scroll-snap row that pages a whole view of cards at a time (two on desktop, one on small
  // screens; CSS decides how many fit). Swipe and trackpad scrolling stay native; the arrows and
  // the arrow keys step one page, and the count and progress line follow wherever the row is.
  $$("[data-pager]").forEach(function (box) {
    var track = $("[data-pager-track]", box);
    var cards = track ? $$(":scope > li", track) : [];
    var n = cards.length;
    if (n < 2) return;
    var prev = $("[data-pager-prev]", box), next = $("[data-pager-next]", box);
    var count = $("[data-pager-count]", box), live = $("[data-pager-live]", box);
    var bar = $("[data-pager-progress]", box);
    var per = 1, page = -1, frame = 0;
    var pad = function (k) { return (k < 10 ? "0" : "") + k; };
    var pages = function () { return Math.ceil(n / per); };
    var label = function (p) {
      var a = p * per + 1, b = Math.min(n, a + per - 1);
      return a === b ? pad(a) : pad(a) + "–" + pad(b);
    };
    var update = function () {
      frame = 0;
      var step = cards[1].offsetLeft - cards[0].offsetLeft;
      per = Math.max(1, Math.round((track.clientWidth + step - cards[0].offsetWidth) / step));
      // The page whose first card is nearest the left edge; the last page also counts once the row
      // can scroll no further (an odd card count can't snap its last page flush left)
      var p = Math.round(track.scrollLeft / (step * per));
      if (track.scrollLeft >= track.scrollWidth - track.clientWidth - 2) p = pages() - 1;
      p = Math.max(0, Math.min(pages() - 1, p));
      page = p;
      if (count) count.textContent = label(p);
      if (bar) { bar.style.width = (100 * per / n) + "%"; box.style.setProperty("--page", p); }
      if (prev) prev.setAttribute("aria-disabled", String(p === 0));
      if (next) next.setAttribute("aria-disabled", String(p === pages() - 1));
    };
    var queue = function () { if (!frame) frame = requestAnimationFrame(update); };
    var go = function (dir) {
      var p = Math.max(0, Math.min(pages() - 1, page + dir));
      if (p === page) return;
      track.scrollTo({ left: cards[p * per].offsetLeft - cards[0].offsetLeft, behavior: reduceMotion ? "auto" : "smooth" });
      if (live) live.textContent = "Showing " + label(p).replace("–", " to ") + " of " + pad(n);
    };
    if (prev) prev.addEventListener("click", function () { go(-1); });
    if (next) next.addEventListener("click", function () { go(1); });
    track.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); go(e.key === "ArrowLeft" ? -1 : 1); }
    });
    track.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    update();
  });

  /* ---- 19. Event buttons after the event ---------------------------------- */
  // Registration buttons carry the event's end (data-event-end, from the build). A page built
  // before the event ended drops them once it is over (on a card, with its "Event details" link,
  // as past cards have none); the next daily rebuild does the same on the server.
  function endedButtons(root) {
    $$("[data-event-end]", root).forEach(function (btn) {
      if (!(Date.parse(btn.getAttribute("data-event-end")) <= Date.now())) return;
      var box = btn.parentNode;
      btn.remove();
      if (box && box.classList.contains("event__cta")) box.remove();
    });
  }
  endedButtons();

  /* ---- 20. Event photo slideshows ------------------------------------------- */
  // Event cards with several photos: Previous/Next buttons (and the arrow keys while focus is in
  // the slideshow) show one photo at a time, wrapping round; the count is announced politely.
  // The calendar panel (§8) runs the same for the photos it shows.
  $$("[data-slides]").forEach(slideshow);
  function slideshow(box) {
    var slides = $$("[data-slide]", box), nav = $("[data-slides-nav]", box), count = $("[data-slide-count]", box);
    if (slides.length < 2 || !nav || box.__fwOn) return;
    box.__fwOn = true;
    var at = 0;
    var show = function (i) {
      at = (i + slides.length) % slides.length;
      slides.forEach(function (img, k) {
        if (k === at) { img.removeAttribute("hidden"); img.removeAttribute("loading"); } else img.setAttribute("hidden", "");
      });
      if (count) count.textContent = (at + 1) + " / " + slides.length;
    };
    nav.hidden = false;
    $("[data-slide-prev]", box).addEventListener("click", function () { show(at - 1); });
    $("[data-slide-next]", box).addEventListener("click", function () { show(at + 1); });
    box.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      show(at + (e.key === "ArrowLeft" ? -1 : 1));
    });
  }

  /* ---- 22. Event announcement bar ------------------------------------------ */
  // The card under the header (tools/render.mjs eventBanner) holds the next few upcoming events,
  // hidden. The first one that has not ended shows, unless this visitor closed it: the close
  // button stores its key (event + date + start time) in localStorage, so it stays closed on every
  // page and after reloads, while a different announcement (the next event, or this one on a new
  // date) shows again. Its own inline script already did this before the page was drawn; this
  // repeats it for markup put in later (GHL pages, §21) and while the event is on says "Happening now".
  // Each page view previews it for 10 seconds: the ring on the close button drains and the seconds
  // count down, then it slides up under the header (not remembered: the next page previews it
  // again). Hovering or focusing it holds the countdown; time in a background tab does not count.
  var ANNOUNCE_KEY = "fw-announce-dismissed", PREVIEW_MS = 10000;
  var previewLeft = {}; // this page view's preview time left, per announcement (survives a §21 swap)
  function dismissedAnnouncements() {
    try { var v = JSON.parse(localStorage.getItem(ANNOUNCE_KEY) || "[]"); return Array.isArray(v) ? v : []; } catch (err) { return []; }
  }
  function slideAway(bar) {
    if (reduceMotion) { bar.hidden = true; return; }
    bar.classList.add("is-leaving");
    setTimeout(function () { bar.hidden = true; bar.classList.remove("is-leaving"); }, 480);
  }
  function announce(root) {
    $$("[data-announce]", root).forEach(function (bar) {
      var items = $$("[data-announce-key]", bar), now = Date.now(), gone = dismissedAnnouncements();
      var item = items.filter(function (it) { return !(Date.parse(it.getAttribute("data-ends-at")) <= now); })[0];
      var key = item && item.getAttribute("data-announce-key");
      if (!item || gone.indexOf(key) > -1 || previewLeft[key] === 0) { bar.hidden = true; return; }
      items.forEach(function (it) { it.hidden = it !== item; });
      var status = $("[data-announce-status]", item);
      if (status && Date.parse(item.getAttribute("data-starts-at")) <= now) status.textContent = "Happening now";
      bar.hidden = false;
      if (bar.__fwOn) return;
      bar.__fwOn = true;
      // Not shown by its inline script (put in later): this plays the slide-in
      bar.setAttribute("data-announce-ready", "");

      // The countdown
      var count = $("[data-announce-count]", bar), secs = $("[data-announce-secs]", bar);
      if (previewLeft[key] == null) previewLeft[key] = PREVIEW_MS;
      if (count) count.hidden = false;
      var frame = 0, last = performance.now();
      var held = function () { return bar.matches(":hover") || bar.contains(doc.activeElement); };
      var tick = function (t) {
        if (!bar.isConnected) return; // replaced by newer markup (§21): that one carries on from here
        var dt = Math.min(t - last, 250); // a background tab pauses frames; that time does not count
        last = t;
        if (!held()) previewLeft[key] = Math.max(0, previewLeft[key] - dt);
        var left = previewLeft[key];
        bar.style.setProperty("--announce-p", (1 - left / PREVIEW_MS).toFixed(4));
        if (secs) secs.textContent = String(Math.ceil(left / 1000));
        if (left <= 0) { frame = 0; slideAway(bar); return; }
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);

      var close = $("[data-announce-close]", bar);
      if (close) close.addEventListener("click", function () {
        var list = dismissedAnnouncements();
        if (list.indexOf(key) < 0) list.push(key);
        try { localStorage.setItem(ANNOUNCE_KEY, JSON.stringify(list.slice(-20))); } catch (err) { /* private mode: closed for this page only */ }
        previewLeft[key] = 0;
        if (frame) cancelAnimationFrame(frame);
        track("announcement_dismiss", {});
        // Focus would be lost with the button: put it at the start of the page content
        var main = $("#main-content");
        if (main && bar.contains(doc.activeElement)) main.focus({ preventScroll: true });
        slideAway(bar);
      });
    });
  }
  announce();

  /* ---- 21. CMS sections put in after load (GHL pages) ----------------------- */
  // GHL pages load the CMS's published content in the browser (js/fw-live.js) and swap in a
  // section whose events or testimonials changed since the page was built. FW_SITE.mount(el)
  // gives the new markup inside el what this file gives the page's own at load: the calendar,
  // the testimonial stack, photo slideshows, ended events' buttons and reveals. The scroll-motion
  // file below adds its own part (gallery rows) with FW_SITE.add.
  var mounts = [
    function (root) { $$("[data-fw-calendar]", root).forEach(calendar); },
    quotePhotos,
    function (root) { $$("[data-carousel]", root).forEach(carousel); },
    endedButtons,
    announce,
    resourceFilters,
    function (root) { $$("[data-slides]", root).forEach(slideshow); },
    function (root) { $$("[data-reveal]", root).forEach(function (el) { if (io) io.observe(el); else el.classList.add("is-in"); }); }
  ];
  var hashFound = false;
  window.FW_SITE = {
    add: function (fn) { mounts.push(fn); },
    mount: function (root) {
      mounts.forEach(function (fn) { try { fn(root); } catch (err) { console.error(err); } });
      // A link to something only the live content has (the announcement bar's /workshops#event-…
      // for an event published after the page was pasted): the browser found no target on load,
      // so go to it now, unless the visitor has already scrolled down the page.
      var id = "";
      try { id = decodeURIComponent(location.hash.slice(1)); } catch (err) { /* malformed hash */ }
      var target = id && doc.getElementById(id);
      if (target && root.contains(target) && !hashFound && window.pageYOffset < 80) { hashFound = true; target.scrollIntoView({ block: "start" }); }
    }
  };

  window.__fwReady = true;
})();


/* ---- js/main.js ---- */
/* ==========================================================================
   Faith Works — scroll motion (every page)
   1. Setup  4. Depth (parallax)  5. Section reveals  5b. Checklist rows  5c. Gallery rows  5i. Inked motto  6. Keeping measurements fresh
   The page scrolls natively (same-page #links glide with CSS scroll-behavior, stopping below the
   sticky header via scroll-padding-top); ScrollTrigger follows the native scroll. The CSS
   reveals (style.css §18, [data-reveal]) stay as they are: this file only reveals sections they
   do not cover, and gives a few chosen elements depth (style.css §18b decides how far each one
   moves). Reduced motion, or a library that did not load: nothing
   here runs, the page scrolls natively and every element stays where the stylesheet put it.
   ========================================================================== */
(function () {
  "use strict";
  if (window.__fwMainDup) return; // this file already ran on the page (see the top)

  /* ---- 1. Setup ----------------------------------------------------------- */
  var doc = document;
  var gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !gsap || !ScrollTrigger) return;

  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }
  gsap.registerPlugin(ScrollTrigger);

  /* ---- 4. Depth (parallax) ------------------------------------------------ */
  // Each element below gets one number, --fw-p, as it crosses the viewport: -1 entering at the
  // bottom, 1 leaving at the top. Elements already on screen when the page opens run 0 → 1 from
  // the top of the page, so nothing shifts as the script starts; the home hero runs 0 → 1 while
  // it scrolls away. style.css §18b turns --fw-p into a few pixels of movement (halved on small
  // screens), on the independent translate/scale properties. Add [data-depth] (optionally with
  // style="--depth: 30") to give another decorative element the same treatment.
  var DEPTH = ".hero, .ahero__photo, .phero__photo, .founder__photo, .business__photo, .talks__photo, .kitart, .cta, [data-depth]";
  $$(DEPTH).forEach(function (el) {
    var hero = el.classList.contains("hero");
    var atLoad = el.getBoundingClientRect().top + window.scrollY < window.innerHeight;
    gsap.fromTo(el, { "--fw-p": hero || atLoad ? 0 : -1 }, {
      "--fw-p": 1, ease: "none",
      scrollTrigger: { trigger: el, start: hero ? "top top" : atLoad ? "clamp(top bottom)" : "top bottom", end: "bottom top", scrub: true }
    });
  });

  /* ---- 5. Section reveals ------------------------------------------------- */
  // Sections the CSS reveals don't cover (most inner pages, programs, articles) fade up as they
  // arrive: each block of a section once, cards in a list a beat apart, and photos settle from a
  // slight zoom. Only what starts below the fold is hidden, so nothing visible ever blinks out;
  // anything with its own entrance animation, and the page's first (hero) section, are left
  // alone. Each block is put back exactly as the stylesheet has it once it has arrived, and
  // focusing into a block, or printing, shows it at once.
  var main = doc.getElementById("main-content");
  var WIDGET = "[data-carousel], [data-logo-marquee], [data-pager], [data-fw-calendar]";
  var shown = function (el) { return el.getClientRects().length > 0; };
  var blocksOf = function (section) {
    var box = section.classList.contains("wrap") ? section : section.querySelector(":scope > .wrap") || section;
    var kids = Array.prototype.filter.call(box.children, shown);
    if (kids.length === 1 && kids[0].children.length > 1 && !kids[0].matches(WIDGET + ", form, ul, ol, figure")) {
      kids = Array.prototype.filter.call(kids[0].children, shown);
    }
    var out = [];
    kids.forEach(function (k) {
      var list = k.matches("ul, ol") && !k.matches(WIDGET) && k.children.length > 1 && k.children.length <= 12;
      out.push.apply(out, list ? Array.prototype.filter.call(k.children, shown) : [k]);
    });
    return out;
  };
  var blocks = [];
  if (main) {
    // Page sections, including those of CMS page documents (.cms-page); the first is the hero
    $$(":scope > section, :scope > article > section, :scope > .cms-page > section", main).forEach(function (section) {
      var before = section.previousElementSibling;
      while (before && before.matches("style, script, template")) before = before.previousElementSibling;
      if (!before || section.matches("[data-reveal]") || section.querySelector("[data-reveal]")) return;
      blocks.push.apply(blocks, blocksOf(section));
    });
    blocks.push.apply(blocks, $$(".article__fig", main));
  }
  blocks = blocks.filter(function (el) {
    return el.getBoundingClientRect().top > window.innerHeight && getComputedStyle(el).animationName === "none" && !el.matches(".goals__item, [data-approach] .journey-list--rail > li");
  });

  var pending = blocks.slice();
  var photos = function (els) {
    var out = [];
    els.forEach(function (el) {
      $$("figure img, picture img", el).forEach(function (img) { if (!img.closest(WIDGET)) out.push(img); });
      if (el.matches("figure")) $$("img", el).forEach(function (img) { if (out.indexOf(img) < 0) out.push(img); });
    });
    return out;
  };
  // Blocks without photos (text cards, the calendar) give an empty list: no tween, no GSAP warning
  var tweenPhotos = function (els, method, vars) {
    var imgs = photos(els);
    if (imgs.length) gsap[method](imgs, vars);
  };
  var reveal = function (els, now) {
    els = els.filter(function (el) { return pending.indexOf(el) > -1; });
    if (!els.length) return;
    pending = pending.filter(function (el) { return els.indexOf(el) < 0; });
    var done = { opacity: 1, y: 0, overwrite: true, clearProps: "opacity,transform,transition" };
    if (now) { gsap.set(els, done); tweenPhotos(els, "set", { scale: 1, clearProps: "transform" }); return; }
    gsap.to(els, Object.assign({ duration: 0.9, ease: "power3.out", stagger: 0.08 }, done));
    tweenPhotos(els, "to", { scale: 1, duration: 1.4, ease: "expo.out", overwrite: true, clearProps: "transform" });
  };
  if (blocks.length) {
    // transition: none while hidden, so a block's own hover transition can't drag the tween
    gsap.set(blocks, { opacity: 0, y: window.innerWidth < 760 ? 18 : 28, transition: "none" });
    tweenPhotos(blocks, "set", { scale: 1.05 });
    ScrollTrigger.batch(blocks, {
      start: "top 90%", once: true,
      onEnter: function (els) { reveal(els); },
      onLeave: function (els) { reveal(els, true); } // jumped past (a #link, a restored position)
    });
    doc.addEventListener("focusin", function (e) {
      var el = pending.filter(function (b) { return b.contains(e.target); });
      if (el.length) reveal(el, true);
    });
    window.addEventListener("beforeprint", function () { reveal(pending.slice(), true); });
  }

  /* ---- 5b. Checklist rows (business: what teams come to us for; professionals: who it's for) */
  // While the heading holds on the left (style.css .goals__head), each row arriving on the right
  // draws its pink rule, pops its check circle, strokes the tick and brings its line up to full
  // strength; scrolling back above a row winds it back. Rows already on screen at load stay drawn.
  var goalTls = [];
  $$("[data-goals] .goals__item").forEach(function (item) {
    if (item.getBoundingClientRect().top < window.innerHeight) return;
    var tl = gsap.timeline({ paused: true })
      .fromTo(item, { "--goal-rule": 0 }, { "--goal-rule": 1, duration: 0.9, ease: "power3.inOut" }, 0)
      .fromTo(item.querySelector(".goals__check"), { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.6, ease: "back.out(1.8)" }, 0.1)
      .fromTo(item.querySelector(".goals__check path"), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.5, ease: "power2.out" }, 0.35)
      .fromTo(item.querySelector(".goals__body") || item.querySelector(".goals__text"), { opacity: 0.2, y: 14 }, { opacity: 1, y: 0, duration: 0.8, ease: "power3.out" }, 0.1);
    goalTls.push(tl);
    ScrollTrigger.create({
      trigger: item, start: "top 80%",
      onEnter: function () { tl.play(); },
      onLeaveBack: function () { tl.reverse(); }
    });
  });
  if (goalTls.length) window.addEventListener("beforeprint", function () { goalTls.forEach(function (tl) { tl.progress(1); }); });


  /* ---- 5c. Gallery rows (homepage events) --------------------------------- */
  // The three photo rows (tools/event-gallery.mjs scrollRows) drift endlessly left, right, left.
  // Each row's tiles are copied (hidden from assistive tech) until the row is wide enough to
  // wrap without a gap, then the row's offset runs modulo one set's width. Scrolling the page
  // adds speed in proportion to how fast it scrolls, eased in and out so the rows surge and
  // settle instead of jumping. Rows only move while the gallery is on screen.
  var SPEEDS = [22, 18, 20];       // px per second at rest, per row
  var BOOST = 0.003, MAX_BOOST = 3; // scroll velocity (px/s) → speed multiplier, and its cap
  $$("[data-srows]").forEach(scrollRows);
  // Rows put in after load (GHL pages, §21 of the file above) start the same way.
  if (window.FW_SITE) window.FW_SITE.add(function (root) { $$("[data-srows]", root).forEach(scrollRows); });
  function scrollRows(box) {
    if (box.__fwRows) return;
    box.__fwRows = true;
    var rows = $$("[data-srow]", box).map(function (row, i) {
      var tiles = Array.prototype.slice.call(row.children);
      if (!tiles.length) return null;
      return { el: row, tiles: tiles, dir: row.getAttribute("data-srow") === "right" ? 1 : -1, speed: SPEEDS[i % SPEEDS.length], pos: 0, loop: 0, set: gsap.quickSetter(row, "x", "px") };
    }).filter(Boolean);
    if (!rows.length) return;
    box.classList.add("is-scrubbed");

    var clone = function (tile) {
      var c = tile.cloneNode(true);
      c.setAttribute("aria-hidden", "true");
      $$("img", c).forEach(function (img) { img.alt = ""; });
      $$("a, button, [tabindex]", c).forEach(function (el) { el.setAttribute("tabindex", "-1"); });
      return c;
    };
    var measure = function () {
      rows.forEach(function (r) {
        r.el.scrollLeft = 0;
        // one set = distance from the first tile to its first copy
        if (r.el.children.length === r.tiles.length) r.tiles.forEach(function (t) { r.el.appendChild(clone(t)); });
        r.loop = r.el.children[r.tiles.length].offsetLeft - r.tiles[0].offsetLeft;
        while (r.loop > 0 && r.el.scrollWidth - r.loop < box.clientWidth + r.loop) {
          r.tiles.forEach(function (t) { r.el.appendChild(clone(t)); });
        }
        r.pos = r.loop ? r.pos % r.loop : 0;
      });
    };
    measure();
    var onResize = function () { clearTimeout(box._fwT); box._fwT = setTimeout(measure, 150); };
    window.addEventListener("resize", onResize);

    var visible = false, boost = 0;
    var trigger = ScrollTrigger.create({
      trigger: box, start: "top bottom", end: "bottom top",
      onToggle: function (self) { visible = self.isActive; },
      onUpdate: function (self) { boost = Math.max(boost, Math.min(Math.abs(self.getVelocity()) * BOOST, MAX_BOOST)); }
    });
    var mult = 1;
    gsap.ticker.add(function tick(time, delta) {
      if (!box.isConnected) { // replaced by newer photos (GHL pages): stop for good
        gsap.ticker.remove(tick);
        trigger.kill();
        window.removeEventListener("resize", onResize);
        return;
      }
      var dt = Math.min(delta, 64) / 1000;
      boost *= Math.pow(0.04, dt);               // the surge fades over about a second
      mult += (1 + boost - mult) * Math.min(1, dt * 6); // ease toward it so speed never jumps
      if (!visible) return;
      rows.forEach(function (r) {
        if (!r.loop) return;
        r.pos = (r.pos + r.speed * mult * dt) % r.loop;
        r.set(r.dir < 0 ? -r.pos : r.pos - r.loop);
      });
    });
  }


  // An illustration arriving (5d, 5e): its blocks a beat apart, then its small parts after them
  var kids = function (el) { return el ? Array.prototype.slice.call(el.children) : []; };
  var settle = function (blocks, parts, delay, dir) {
    gsap.fromTo(blocks, { autoAlpha: 0, y: 18 * dir }, { autoAlpha: 1, y: 0, duration: 0.7, ease: "power3.out", stagger: 0.08, delay: delay, overwrite: true });
    gsap.fromTo(parts, { autoAlpha: 0, y: 8 * dir }, { autoAlpha: 1, y: 0, duration: 0.5, ease: "power2.out", stagger: 0.035, delay: delay + 0.25, overwrite: true });
  };

  /* ---- 5d. Use-case story (build; also the program pages and the starter kit) */
  // Wide, tall screens: .is-live turns the section into a scroll story (css/style.css §2). The
  // case crossing the middle of the screen is the active one; its output glides into the frame
  // (the old one leaves the way the page is moving) and the output's parts settle in a beat
  // apart. The rail fills with the scroll. Elsewhere each output arrives once, as it scrolls in.
  var story = doc.querySelector("[data-story]");
  if (story) {
    var steps = $$("[data-story-step]", story), arts = $$("[data-story-art]", story);
    // The small pieces of each output (not its top-level blocks, which arrive first)
    var PARTS = ".bw-cal__grid .is-post, .bw-inbox__row, .bw-inbox__summary, .bw-checks > span, .bw-inbox__send, .bw-ask__docs span, .bw-ask__refs > span, .bw-site__hero > *, .bw-site__shape, .bw-site__checks span, .bw-path__chips > span, .bw-path__mini, .bw-path__row > .bw-mark, .proto__page > span, .proto__row, .preview__table tbody tr, .preview__plan li, .preview__msg, .bw-kitpage .bw-path__row, .bw-kitpage__table tbody tr, .bw-kitscene__side > *, .bw-kitflow__step, .bw-kitfaces > *, .bw-kitpage__field, .bw-kitpage__prompt > span, .bw-kitpage__next li";
    var settleArt = function (art, delay, dir) { settle(kids(art.firstElementChild), $$(PARTS, art), delay, dir); };
    var mm = gsap.matchMedia();

    mm.add("(min-width: 961px) and (min-height: 680px)", function () {
      story.classList.add("is-live");
      // The frame keeps one height (css/style.css), at least the tallest output's, which also
      // paces the cases and places it on screen; the outputs sit centred in it.
      var current = -1;
      var measureFrame = function () {
        var tallest = Math.max.apply(null, arts.map(function (a) { return a.offsetHeight; }));
        story.style.setProperty("--fit-h", tallest + "px");
      };
      measureFrame();
      var frameObs = "ResizeObserver" in window ? new ResizeObserver(function () { measureFrame(); refresh(); }) : null;
      if (frameObs) arts.forEach(function (a) { frameObs.observe(a); });
      var show = function (i, dir, instant) {
        if (i === current) return;
        var prev = arts[current];
        current = i;
        steps.forEach(function (s, n) { s.classList.toggle("is-active", n === i); });
        story.setAttribute("data-active", i); // the frame's gradient, one per case (css/style.css)
        var art = arts[i];
        // Every other output still showing leaves (more than one when a scroll skips a case)
        arts.forEach(function (a) {
          if (a === art || (gsap.getProperty(a, "autoAlpha") === 0 && !gsap.getTweensOf(a).length)) return;
          a.classList.remove("is-active");
          gsap.to(a, { autoAlpha: 0, y: -20 * dir, scale: 0.985, duration: 0.4, ease: "power2.in", overwrite: true });
        });
        art.classList.add("is-active");
        if (instant) { gsap.set(art, { autoAlpha: 1, y: 0, scale: 1 }); return; }
        gsap.fromTo(art, { autoAlpha: 0, y: 28 * dir, scale: 0.985 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.85, ease: "expo.out", delay: prev ? 0.2 : 0, overwrite: true });
        settleArt(art, prev ? 0.25 : 0.05, dir);
      };

      var triggers = steps.map(function (step, i) {
        return ScrollTrigger.create({
          trigger: step, start: "top 55%", end: "bottom 55%",
          onEnter: function () { show(i, 1); },
          onEnterBack: function () { show(i, -1); }
        });
      });
      gsap.fromTo("[data-story-rail]", { scaleY: 0 }, {
        scaleY: 1, ease: "none",
        scrollTrigger: { trigger: story, start: "top 55%", end: "bottom 55%", scrub: 0.4 }
      });
      // The frame arrives once with the section; whichever case is in view (or the first) shows
      var first = 0;
      triggers.forEach(function (t, n) { if (t.scroll() >= t.start) first = n; });
      show(first, 1, true);
      gsap.from(story.querySelector("[data-story-frame]"), {
        autoAlpha: 0, y: 40, duration: 1, ease: "expo.out",
        scrollTrigger: { trigger: story, start: "top 85%", once: true, onEnter: function () { settleArt(arts[current], 0.15, 1); } }
      });

      return function () {
        if (frameObs) frameObs.disconnect();
        story.style.removeProperty("--fit-h");
        story.removeAttribute("data-active");
        story.classList.remove("is-live");
        steps.concat(arts).forEach(function (el) { el.classList.remove("is-active"); });
      };
    });

    mm.add("(max-width: 960px), (max-height: 679px)", function () {
      arts.forEach(function (art) {
        if (art.getBoundingClientRect().top < window.innerHeight) return; // already on screen: leave it be
        gsap.set(kids(art.firstElementChild).concat($$(PARTS, art)), { autoAlpha: 0 });
        ScrollTrigger.create({ trigger: art, start: "top 85%", once: true, onEnter: function () { art.classList.add("is-active"); settleArt(art, 0, 1); } });
      });
      return function () { arts.forEach(function (art) { art.classList.remove("is-active"); }); };
    });
  }


  /* ---- 5e. Faith AI system card (build) ----------------------------------- */
  // The card rises in as it scrolls into view, then the way the use-case outputs do: the hub,
  // the three panels and the approval a beat apart, then each panel's rows, draft and chips.
  // .is-active lets css/style.css tick the approval in last. Only a card below the fold waits.
  var sys = doc.querySelector(".bw-sys");
  if (sys && sys.getBoundingClientRect().top > window.innerHeight) {
    var sysParts = $$(".bw-panel__row, .bw-panel__msg, .bw-panel__foot, .bw-panel__search, .bw-panel__hit", sys);
    gsap.set(sys, { autoAlpha: 0, y: window.innerWidth < 760 ? 18 : 28 });
    gsap.set(kids(sys).concat(sysParts), { autoAlpha: 0 });
    ScrollTrigger.create({
      trigger: sys, start: "top 85%", once: true,
      onEnter: function () {
        gsap.to(sys, { autoAlpha: 1, y: 0, duration: 0.9, ease: "expo.out", clearProps: "transform" });
        settle(kids(sys), sysParts, 0.15, 1);
        sys.classList.add("is-active");
      }
    });
  }


  /* ---- 5g. Your AI journey (professionals) -------------------------------- */
  // The Build with AI story (5d) with circular visuals. Wide, tall screens: .is-live turns the
  // section into a scroll story (css/style.css §4). The step crossing the middle of the
  // screen is the active one; its visual turns into the orb (the old one turns away the way the
  // page is moving), then its parts pop in and its rings draw. The rail fills and the orb's dial
  // turns with the scroll. Elsewhere each visual arrives once, as it scrolls in; nothing is pinned.
  var journey = doc.querySelector("[data-journey]");
  if (journey) {
    var jsteps = $$("[data-journey-step]", journey), jarts = $$("[data-journey-art]", journey);
    var jsegs = $$(".pp-orb__seg", journey);
    var JPARTS = ".pp-disc, .pp-chip, .pp-art__field > .pp-face, .pp-hub__doc, .pp-hub__core";
    // Each visual's parts pop in a beat apart while its arcs, weeks and traces draw round. Not
    // every visual has traces or live bars: an empty list gets no tween (and no GSAP warning).
    var tweenAll = function (sel, art, from, to) {
      var els = $$(sel, art);
      if (els.length) gsap.fromTo(els, from, to);
    };
    var settleJourney = function (art, delay) {
      tweenAll(JPARTS, art, { autoAlpha: 0, scale: 0.6 }, { autoAlpha: 1, scale: 1, duration: 0.7, ease: "back.out(1.6)", stagger: 0.05, delay: delay, overwrite: true });
      $$(".pp-arc, .pp-week", art).forEach(function (el, n) {
        var dash = getComputedStyle(el).getPropertyValue("--dash").trim(), len = dash.split(/\s+/);
        gsap.fromTo(el, { strokeDasharray: "0 " + (parseFloat(len[0]) + parseFloat(len[1])) }, { strokeDasharray: dash, duration: 0.9, ease: "power2.inOut", delay: delay + 0.15 + n * 0.09, overwrite: true });
      });
      tweenAll(".pp-hub__trace", art, { strokeDasharray: "1 1", strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.8, ease: "power2.inOut", stagger: 0.05, delay: delay + 0.1, overwrite: true });
      tweenAll(".pp-live__bar b", art, { scaleX: 0 }, { scaleX: 1, duration: 1.2, ease: "power2.inOut", delay: delay + 0.5, overwrite: true });
    };
    var jmm = gsap.matchMedia();

    jmm.add("(min-width: 961px) and (min-height: 680px)", function () {
      journey.classList.add("is-live");
      var current = -1;
      var show = function (i, dir, instant) {
        if (i === current) return;
        var prev = jarts[current];
        current = i;
        jsteps.forEach(function (s, n) { s.classList.toggle("is-active", n === i); });
        jsegs.forEach(function (s, n) { s.classList.toggle("is-on", n <= i); s.classList.toggle("is-current", n === i); });
        journey.setAttribute("data-active", i); // the stage's gradient, one per step (css/style.css)
        var art = jarts[i];
        // Every other visual still showing turns away (more than one when a scroll skips a step)
        jarts.forEach(function (a) {
          if (a === art || (gsap.getProperty(a, "autoAlpha") === 0 && !gsap.getTweensOf(a).length)) return;
          a.classList.remove("is-active");
          gsap.to(a, { autoAlpha: 0, scale: 0.88, rotation: -16 * dir, duration: 0.45, ease: "power2.in", overwrite: true });
        });
        art.classList.add("is-active");
        if (instant) { gsap.set(art, { autoAlpha: 1, scale: 1, rotation: 0 }); return; }
        gsap.fromTo(art, { autoAlpha: 0, scale: 0.88, rotation: 16 * dir }, { autoAlpha: 1, scale: 1, rotation: 0, duration: 0.95, ease: "expo.out", delay: prev ? 0.2 : 0, overwrite: true });
        settleJourney(art, prev ? 0.3 : 0.05);
      };

      var triggers = jsteps.map(function (step, i) {
        return ScrollTrigger.create({
          trigger: step, start: "top 55%", end: "bottom 55%",
          onEnter: function () { show(i, 1); },
          onEnterBack: function () { show(i, -1); }
        });
      });
      // The rail fills with the scroll, as on Build with AI (5d)
      gsap.fromTo("[data-journey-rail]", { scaleY: 0 }, {
        scaleY: 1, ease: "none",
        scrollTrigger: { trigger: journey, start: "top 55%", end: "bottom 55%", scrub: 0.4 }
      });
      gsap.fromTo("[data-journey-ticks]", { rotation: 0 }, {
        rotation: 120, svgOrigin: "200 200", ease: "none",
        scrollTrigger: { trigger: journey, start: "top bottom", end: "bottom top", scrub: 0.6 }
      });
      // The orb arrives once with the section; whichever step is in view (or the first) shows
      var first = 0;
      triggers.forEach(function (t, n) { if (t.scroll() >= t.start) first = n; });
      show(first, 1, true);
      gsap.from("[data-journey-frame]", {
        autoAlpha: 0, scale: 0.9, duration: 1.1, ease: "expo.out",
        scrollTrigger: { trigger: journey, start: "top 85%", once: true, onEnter: function () { settleJourney(jarts[current], 0.2); } }
      });
      // Tabbing to a step's link shows that step's visual
      var onFocus = function (e) {
        var n = jsteps.indexOf(e.target.closest("[data-journey-step]"));
        if (n > -1) show(n, n < current ? -1 : 1);
      };
      journey.addEventListener("focusin", onFocus);

      return function () {
        journey.removeEventListener("focusin", onFocus);
        journey.classList.remove("is-live");
        journey.removeAttribute("data-active");
        gsap.set(jarts, { clearProps: "all" });
        jsteps.concat(jarts, jsegs).forEach(function (el) { el.classList.remove("is-active", "is-on", "is-current"); });
      };
    });

    jmm.add("(max-width: 960px), (max-height: 679px)", function () {
      jarts.forEach(function (art) {
        if (art.getBoundingClientRect().top < window.innerHeight) { art.classList.add("is-active"); return; } // already on screen: leave it be
        gsap.set(art, { autoAlpha: 0, scale: 0.92, rotation: 10 });
        gsap.set($$(JPARTS, art), { autoAlpha: 0 });
        ScrollTrigger.create({
          trigger: art, start: "top 85%", once: true,
          onEnter: function () {
            art.classList.add("is-active");
            gsap.to(art, { autoAlpha: 1, scale: 1, rotation: 0, duration: 1, ease: "expo.out", clearProps: "transform" });
            settleJourney(art, 0.15);
          }
        });
      });
      return function () { jarts.forEach(function (art) { art.classList.remove("is-active"); }); };
    });
    window.addEventListener("beforeprint", function () {
      gsap.set(jarts.concat($$(JPARTS, journey)), { autoAlpha: 1, scale: 1, rotation: 0 });
    });
  }


  /* ---- 5h. Our approach steps (about) ------------------------------------- */
  // The heading and intro arrive with the section reveals (5); the five steps (Learn → Improve)
  // then come in one at a time as each one scrolls up: the yellow line from the step before draws
  // down, the step's pink node pops, and the row rises in with its label a beat behind.
  // Scrolling back above a step winds it back. Nothing is pinned; steps already on screen at load
  // stay as they are.
  // A fast scroll that brings in several steps at once still plays them in order, a beat apart.
  var approachTls = [], approachNext = 0;
  var playStep = function (tl) {
    var now = gsap.ticker.time, at = Math.max(now, approachNext);
    approachNext = at + 0.18;
    gsap.delayedCall(at - now, function () { if (!tl.reversed()) tl.play(); });
  };
  $$("[data-approach] .journey-list--rail").forEach(function (list) {
    var steps = $$(":scope > li", list);
    steps.forEach(function (step, i) {
      if (step.getBoundingClientRect().top < window.innerHeight) return;
      var tl = gsap.timeline({ paused: true });
      if (i) tl.fromTo(steps[i - 1], { "--jl-line": 0 }, { "--jl-line": 1, duration: 0.6, ease: "power2.inOut" }, 0);
      tl.fromTo(step, { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: "power3.out" }, i ? 0.3 : 0)
        .fromTo(step, { "--jl-node": 0 }, { "--jl-node": 1, duration: 0.55, ease: "back.out(2.2)" }, i ? 0.4 : 0.1)
        .fromTo(step.querySelector("b"), { x: -10, opacity: 0 }, { x: 0, opacity: 1, duration: 0.6, ease: "power2.out" }, i ? 0.45 : 0.15);
      approachTls.push(tl);
      ScrollTrigger.create({
        trigger: step, start: "top 82%",
        onEnter: function () { tl.reversed(false); playStep(tl); },
        onLeaveBack: function () { tl.reverse(); }
      });
    });
  });
  if (approachTls.length) window.addEventListener("beforeprint", function () { approachTls.forEach(function (tl) { tl.progress(1); }); });


  /* ---- 5i. Inked motto (home hero) ------------------------------------------ */
  // [data-ink-scroll] text starts pale and fills in to Charcoal one letter after another as it
  // scrolls up the screen. Screen readers get the plain text; the letters are decoration. Without
  // this script (reduced motion, no GSAP) the text simply shows in full Charcoal.
  $$("[data-ink-scroll]").forEach(function (el) {
    var text = el.textContent.trim();
    var letters = doc.createElement("span");
    letters.setAttribute("aria-hidden", "true");
    text.split(/(\s+)/).forEach(function (part) {
      if (/^\s+$/.test(part)) { letters.appendChild(doc.createTextNode(" ")); return; }
      var word = doc.createElement("span");
      word.style.whiteSpace = "nowrap";
      part.split("").forEach(function (ch) {
        var c = doc.createElement("span");
        c.textContent = ch;
        word.appendChild(c);
      });
      letters.appendChild(word);
    });
    var label = doc.createElement("span");
    label.className = "sr-only";
    label.textContent = text;
    el.textContent = "";
    el.appendChild(label);
    el.appendChild(letters);
    gsap.fromTo(letters.querySelectorAll("span > span"), { opacity: 0.16 }, {
      opacity: 1, ease: "none", stagger: 0.1,
      scrollTrigger: { trigger: el, start: "clamp(top 92%)", end: "top 45%", scrub: true }
    });
  });

  /* ---- 6. Keeping measurements fresh -------------------------------------- */
  // ScrollTrigger re-measures on resize and load by itself. Content that changes the page's
  // height afterwards (fonts, an opened FAQ, a filtered list, the calendar) refreshes it once
  // things settle, so triggers and parallax ranges never point at old positions.
  var queued = 0, height = 0;
  var refresh = function () { clearTimeout(queued); queued = setTimeout(function () { ScrollTrigger.refresh(); }, 200); };
  if ("ResizeObserver" in window) {
    new ResizeObserver(function (entries) {
      var h = Math.round(entries[0].contentRect.height);
      if (height && h !== height) refresh();
      height = h;
    }).observe(doc.body);
  }
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(refresh);

  // For other scripts (and the console): a way to re-measure
  window.fwMotion = { refresh: refresh };
})();


/* ---- js/main.js ---- */
/* ==========================================================================
   Faith Works — lead forms (brief §5 required form behavior, §12 states, §14)
   - Visible labels, required checks, accessible errors (field + summary)
   - Duplicate-submit protection, honeypot + time trap for spam
   - Hidden context: source page, UTMs, offer ID, timestamp, request ID
     (idempotency key, reused on retry), consent state + wording version
   - Success only after the destination confirms storage; on failure the
     entries stay and a retry/contact option is shown. Never a false success.
   - preview mode (staging): validates and shows what would be recorded,
     states plainly that nothing was sent.
   ========================================================================== */
(function () {
  "use strict";
  if (window.__fwMainDup) return; // this file already ran on the page (see the top)
  var doc = document;
  var cfg = window.FW_CONFIG || { forms: { mode: "preview" } };
  var track = window.fwTrack || function () {};
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"];

  function $(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }
  function store(get, key, value) {
    try { return get ? sessionStorage.getItem(key) : sessionStorage.setItem(key, value); } catch (e) { return null; }
  }
  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return "r-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
  }

  // Keep campaign tags for the session, so a lead keeps its source after navigating
  var params = new URLSearchParams(location.search);
  var utm = {};
  try { utm = JSON.parse(store(true, "fw_utm") || "{}"); } catch (e) { utm = {}; }
  if (UTM_KEYS.some(function (k) { return params.get(k); })) {
    utm = {};
    UTM_KEYS.forEach(function (k) { if (params.get(k)) utm[k] = params.get(k).slice(0, 200); });
    store(false, "fw_utm", JSON.stringify(utm));
  }

  function labelOf(input) {
    var l = doc.querySelector('label[for="' + input.id + '"]');
    return l ? l.textContent.replace(/\(optional\)/, "").trim() : input.name;
  }

  function validate(input) {
    var v = (input.value || "").trim();
    var name = labelOf(input);
    if (input.type === "checkbox") return "";
    if (input.required && !v) return "Enter your " + name.toLowerCase() + ".";
    if (!v) return "";
    if (input.type === "email" && !EMAIL.test(v)) return "Enter a valid email address, like name@example.com.";
    if (input.type === "number" && (isNaN(Number(v)) || Number(v) < Number(input.min || 0))) return "Enter a number for " + name.toLowerCase() + ".";
    if (input.maxLength > 0 && v.length > input.maxLength) return "Keep " + name.toLowerCase() + " under " + input.maxLength + " characters.";
    return "";
  }

  function showError(input, msg) {
    var err = doc.getElementById(input.id + "-error");
    input.setAttribute("aria-invalid", msg ? "true" : "false");
    if (err) { err.textContent = msg; err.hidden = !msg; }
  }

  function init(form) {
    var key = form.getAttribute("data-fw-form");
    var fields = $$("input:not([type=hidden]):not([name=website]), select, textarea", form);
    var submit = $(".form__submit", form);
    var label = $(".form__label", form);
    var summary = $(".form__summary", form);
    var status = $(".form__status", form);
    var started = false;
    var renderedAt = Date.now();
    var requestId = uuid();

    // Prefill from links: /contact/?type=corporate, /workshops/?event=<id>#notify
    var type = params.get("type");
    var typeSelect = $("select[name=inquiry_type]", form);
    if (type && typeSelect && $('option[value="' + type + '"]', typeSelect)) typeSelect.value = type;
    var ev = params.get("event");
    var evSelect = $("select[name=event_interest]", form);
    if (ev && evSelect && $('option[value="' + ev + '"]', evSelect)) evSelect.value = ev;

    form.addEventListener("input", function (e) {
      if (!started) { started = true; track("form_start", { form_id: key, offer_id: form.getAttribute("data-offer-id") }); }
      if (e.target.getAttribute("aria-invalid") === "true") showError(e.target, validate(e.target));
    });
    fields.forEach(function (f) {
      f.addEventListener("blur", function () { if (f.value.trim()) showError(f, validate(f)); });
    });

    function setBusy(busy) {
      form.setAttribute("aria-busy", String(busy));
      submit.disabled = busy;
      label.textContent = busy ? "Sending…" : submit.getAttribute("data-label");
    }
    submit.setAttribute("data-label", label.textContent);

    function payload() {
      var data = {};
      new FormData(form).forEach(function (value, name) {
        if (name === "website") return;
        data[name] = String(value).trim();
      });
      if (data.email) data.email = data.email.toLowerCase();
      var consent = $("input[name=consent_marketing]", form);
      return {
        form_id: key,
        request_id: requestId,
        offer_id: form.getAttribute("data-offer-id"),
        offer_title: form.getAttribute("data-offer-title"),
        source_page: location.pathname,
        submitted_at: new Date().toISOString(),
        utm: utm,
        // Spam signals the server records (it never trusts the browser's own checks alone)
        hp: $("input[name=website]", form).value,
        elapsed_ms: Date.now() - renderedAt,
        consent: consent ? {
          marketing: consent.checked ? "yes" : "no",
          wording: consent.checked ? $('label[for="' + consent.id + '"]', form).textContent.trim() : null,
          wording_version: cfg.consentWordingVersion,
          recorded_at: new Date().toISOString()
        } : null,
        fields: data
      };
    }

    function message(kind, html) {
      status.className = "form__status form__status--" + kind;
      status.innerHTML = html;
      if (kind !== "busy") { status.setAttribute("tabindex", "-1"); status.focus({ preventScroll: false }); }
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (form.getAttribute("aria-busy") === "true") return; // double-click / rapid repeat

      // Spam: honeypot filled, or submitted faster than a person can type
      if ($("input[name=website]", form).value) return;
      if (Date.now() - renderedAt < 2500) {
        message("error", "<p>Please take a moment to check your details, then send again.</p>");
        renderedAt = 0;
        return;
      }

      var errors = [];
      fields.forEach(function (f) {
        var msg = validate(f);
        showError(f, msg);
        if (msg) errors.push({ id: f.id, msg: msg });
      });
      if (errors.length) {
        summary.innerHTML = "<p><strong>Please check " + (errors.length === 1 ? "1 field" : errors.length + " fields") + ":</strong></p><ul>" +
          errors.map(function (x) { return '<li><a href="#' + x.id + '">' + x.msg + "</a></li>"; }).join("") + "</ul>";
        summary.hidden = false;
        summary.focus();
        return;
      }
      summary.hidden = true;
      var body = payload();

      if ((cfg.forms || {}).mode !== "endpoint" || !cfg.forms.endpoint) {
        var rows = Object.keys(body.fields).map(function (k) { return "<li><code>" + k + "</code>: " + escapeHtml(body.fields[k] || "(empty)") + "</li>"; }).join("");
        var redirect = form.getAttribute("data-redirect");
        message("preview",
          "<p><strong>Preview only. Nothing was sent.</strong> This staging form is not connected to the CRM yet, so your details were not stored and no email will arrive.</p>" +
          "<details><summary>What would be recorded</summary><ul>" + rows +
          "<li><code>offer_id</code>: " + escapeHtml(body.offer_id) + "</li><li><code>source_page</code>: " + escapeHtml(body.source_page) + "</li>" +
          "<li><code>utm</code>: " + escapeHtml(JSON.stringify(body.utm)) + "</li>" +
          (body.consent ? "<li><code>consent_marketing</code>: " + body.consent.marketing + " (" + escapeHtml(body.consent.wording_version) + ")</li>" : "") +
          "<li><code>request_id</code>: " + body.request_id + "</li></ul></details>" +
          (redirect ? '<p><a class="text-link" href="' + redirect + '">Preview the thank-you page</a></p>' : ""));
        return;
      }

      setBusy(true);
      message("busy", "<p>Sending your request…</p>");
      var ctrl = "AbortController" in window ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, cfg.forms.timeoutMs || 15000);
      fetch(cfg.forms.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": body.request_id },
        body: JSON.stringify(body),
        signal: ctrl ? ctrl.signal : undefined,
        credentials: "same-origin"
      }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (json) {
          if (!res.ok || !json.ok) { var err = new Error("not stored"); err.status = res.status; err.body = json; throw err; }
          return json;
        });
      }).then(function (json) {
        clearTimeout(timer);
        track("lead_created", { form_id: key, offer_id: body.offer_id });
        if (key === "corporate_inquiry") track("corporate_inquiry", { offer_id: body.offer_id });
        var redirect = form.getAttribute("data-redirect");
        if (redirect) {
          location.assign(redirect + (json.delivery === "pending" ? "?delivery=pending" : ""));
          return;
        }
        form.classList.add("is-done");
        message("success", "<h3>" + escapeHtml(form.getAttribute("data-success")) + "</h3>" +
          "<p>Your request: <strong>" + escapeHtml(body.offer_title) + "</strong>.</p>");
        requestId = uuid();
      }).catch(function (err) {
        clearTimeout(timer);
        setBusy(false);
        // The server checks the same rules; show its field messages where they belong
        var invalid = err && err.status === 422 && err.body && err.body.error && err.body.error.fields;
        if (invalid && invalid.length) {
          invalid.forEach(function (x) { var input = doc.getElementById(key + "-" + x.field); if (input) showError(input, x.message); });
          message("error", "<p><strong>Please check the highlighted fields, then send again.</strong></p>");
          return;
        }
        if (err && err.status === 429) {
          message("error", "<p><strong>We received several requests from your connection.</strong> Please wait a few minutes, then try again.</p>" +
            '<p>Or email <a href="mailto:' + cfg.contactEmail + '">' + cfg.contactEmail + "</a>.</p>");
          return;
        }
        message("error", "<p><strong>We could not complete your request. Please try again.</strong> Your details are still in the form.</p>" +
          '<p>If it keeps failing, email <a href="mailto:' + cfg.contactEmail + '">' + cfg.contactEmail + "</a>.</p>");
      });
    });
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  }

  $$("form[data-fw-form]").forEach(init);
})();


/* ---- js/main.js ---- */
/* ==========================================================================
   Faith Works — homepage redesign (review route /home-redesign/ only)
   Loaded after js/main.js and js/main.js (deferred, in order), so GSAP and ScrollTrigger are
   already running. js/main.js keeps doing what it does on the homepage
   (tabs, testimonial deck, logo-strip toggle); this file adds only the redesign's own motion:
   1. Journey progress rail  2. Station threads  3. Constellation parallax
   4. Journey pin (wide screens)  5. Scene scrubs (photo, night glow, gallery drift, finale)
   Reduced motion or a library that did not load: nothing here moves; every thread is drawn,
   the journey is a plain tabbed section and the finale's tools sit in their ring.
   ========================================================================== */
(function () {
  "use strict";
  if (window.__fwMainDup) return; // this file already ran on the page (see the top)

  var doc = document;
  var page = doc.querySelector(".hr-page");
  if (!page) return;
  function $(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- 1. Journey progress rail ------------------------------------------- */
  // The pink rail beside the five stages fills to the selected one, however it was chosen
  // (click, arrow keys, or the pinned scroll below).
  var steps = $("[data-hr-steps]");
  var stepTabs = steps ? $$("[data-step]", steps) : [];
  var selectedStep = function () {
    for (var i = 0; i < stepTabs.length; i++) if (stepTabs[i].getAttribute("aria-selected") === "true") return i;
    return 0;
  };
  if (steps && stepTabs.length > 1) {
    var paint = function () { steps.style.setProperty("--hr-step", (selectedStep() / (stepTabs.length - 1)).toFixed(3)); };
    new MutationObserver(paint).observe(steps, { subtree: true, attributes: true, attributeFilter: ["aria-selected"] });
    paint();
  }

  var gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
  if (reduceMotion || !gsap || !ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  /* ---- 2. Station threads ------------------------------------------------- */
  // Each thread draws down from its glass tile into the scene's heading as the seam rises
  // through the lower half of the screen, and undraws on the way back up.
  $$("[data-hr-thread]").forEach(function (thread) {
    var scene = thread.closest(".hr-scene") || thread.parentNode;
    var routes = thread.closest(".hr-routes");
    gsap.fromTo(thread, { "--draw": 0 }, {
      "--draw": 1, ease: "none",
      scrollTrigger: routes
        ? { trigger: routes, start: "top 75%", end: "bottom 60%", scrub: true }
        : { trigger: scene, start: "top 92%", end: "top 40%", scrub: true }
    });
  });

  /* ---- 3. Constellation parallax ------------------------------------------ */
  // The tools lean toward the pointer, each by its own depth (--z), on a damped spring; the
  // wires stay put, so nearer tiles seem to float above them. Mouse and trackpad only.
  var cons = $("[data-hr-cons]");
  if (cons && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    var hero = cons.closest(".hr-hero");
    var aim = { x: 0, y: 0 }, at = { x: 0, y: 0 }, vel = { x: 0, y: 0 }, raf = 0, prev = 0, onScreen = true;
    var loop = function (now) {
      var dt = Math.min(0.1, (now - (prev || now)) / 1000);
      prev = now;
      ["x", "y"].forEach(function (k) {
        for (var s = 0; s < 4; s++) { vel[k] += (25 * (aim[k] - at[k]) - 10 * vel[k]) * dt / 4; at[k] += vel[k] * dt / 4; }
      });
      cons.style.setProperty("--mx", at.x.toFixed(3));
      cons.style.setProperty("--my", at.y.toFixed(3));
      var settled = Math.abs(aim.x - at.x) + Math.abs(aim.y - at.y) + Math.abs(vel.x) + Math.abs(vel.y) < 0.002;
      raf = onScreen && !settled ? requestAnimationFrame(loop) : 0;
      if (!raf) prev = 0;
    };
    var wake = function () { if (onScreen && !raf) raf = requestAnimationFrame(loop); };
    hero.addEventListener("pointermove", function (e) {
      var r = hero.getBoundingClientRect();
      aim.x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
      aim.y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2));
      wake();
    }, { passive: true });
    hero.addEventListener("pointerleave", function () { aim.x = 0; aim.y = 0; wake(); });
    new IntersectionObserver(function (entries) { onScreen = entries[0].isIntersecting; wake(); }).observe(hero);
  }

  /* ---- 4. Journey pin (wide screens) -------------------------------------- */
  // The page's one pinned moment. On wide screens the charcoal scene holds still while the scroll
  // walks Learn → Apply → Build → Implement → Improve (about 60% of a screen per stage), choosing
  // each stage's tab exactly as a click would. Choosing a tab yourself moves the scroll to that
  // stage, so the two never disagree. Narrower screens keep the plain tabs.
  var pin = $("[data-hr-pin]");
  if (pin && stepTabs.length > 1) {
    gsap.matchMedia().add("(min-width: 1101px) and (min-height: 640px)", function () {
      var n = stepTabs.length, driving = false;
      var st = ScrollTrigger.create({
        trigger: pin, pin: true, start: "top top", end: function () { return "+=" + Math.round(window.innerHeight * 0.6 * (n - 1)); },
        onUpdate: function (self) {
          var i = Math.min(n - 1, Math.round(self.progress * (n - 1)));
          if (i === selectedStep()) return;
          driving = true;
          stepTabs[i].click();
          driving = false;
        }
      });
      var follow = function (e) {
        if (driving || !st.isActive && !e.isTrusted) return;
        var i = stepTabs.indexOf(e.currentTarget);
        if (i < 0 || !st.isActive) return;
        var y = st.start + (st.end - st.start) * (i / (n - 1));
        window.scrollTo({ top: Math.round(y) + 1, behavior: "smooth" });
      };
      stepTabs.forEach(function (t) { t.addEventListener("click", follow); });
      return function () { stepTabs.forEach(function (t) { t.removeEventListener("click", follow); }); };
    });
  }

  /* ---- 5. Scene scrubs ----------------------------------------------------- */
  var scrub = function (el, prop, from, to, trigger) {
    if (!el) return;
    var o = {}, f = {};
    f[prop] = from; o[prop] = to; o.ease = "none";
    o.scrollTrigger = Object.assign({ trigger: el, start: "top bottom", end: "bottom top", scrub: true }, trigger || {});
    gsap.fromTo(el, f, o);
  };
  // The organization photo drifts inside its frame; the night horizon rises as the scene arrives
  scrub($(".hr-org"), "--hr-org", -1, 1);
  scrub($(".hr-night"), "--hr-night", 0, 1, { start: "top bottom", end: "top top" });
  // Gallery: every third photo drifts against the scroll, so the spread reads in layers
  $$(".hr-photos__tile").forEach(function (tile, i) {
    if (i % 3 !== 1) return;
    scrub(tile, "--hr-drift", 1.6, -1.6);
  });
  // Finale: the tools from the hero gather in round the last line as it arrives
  scrub($(".hr-finale"), "--gather", 0, 1, { start: "top bottom", end: "center 60%" });
})();



/* ---- js/main.js ---- */
/* ==========================================================================
   Image preview (lightbox). Click or tap any content image to see it large, with its caption and
   an × button (Esc and a click outside the image also close it). Images inside links or buttons
   keep their link; logos, icons (.svg) and small images are left alone; [data-no-zoom] opts out.
   Self-contained on purpose (own styles, no site helpers): the GHL Resources embed
   (poc/ghl-resources-cms/build.mjs) copies the block between the fw-lightbox markers into its
   bundle and calls FWLightbox.attach(shadowRoot). Brand palette only.
   ========================================================================== */
/* fw-lightbox:start */
(function () {
  "use strict";
  if (window.__fwMainDup) return; // this file already ran on the page (see the top)
  if (window.FWLightbox) return;
  var CSS = ".fw-zoom{cursor:zoom-in}" +
    ".fw-zoom:focus-visible{outline:3px solid #FBC522;outline-offset:3px}" +
    ".fw-lb{position:fixed;inset:0;width:100vw;max-width:none;height:100vh;height:100dvh;max-height:none;margin:0;padding:72px 16px 24px;border:0;background:transparent;color:#FAF8F4;overflow:auto}" +
    ".fw-lb[open]{display:grid;place-items:center}" +
    // Quick clicks on the controls must not select the photo (the browser tints it blue); captions stay selectable
    ".fw-lb{-webkit-user-select:none;user-select:none}.fw-lb__cap{-webkit-user-select:text;user-select:text}.fw-lb__img::selection{background:transparent}" +
    ".fw-lb::backdrop{background:rgb(26 26 26 / 0.9);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}" +
    ".fw-lb:not([open]){display:none}" +
    ".fw-lb__fig{display:grid;justify-items:center;gap:14px;margin:0;max-width:min(1400px,100%)}" +
    ".fw-lb__img{display:block;width:auto;height:auto;max-width:100%;max-height:calc(100vh - 160px);max-height:calc(100dvh - 160px);border-radius:12px;background:#FAF8F4;box-shadow:0 30px 60px -20px rgb(0 0 0 / 0.6);cursor:zoom-out}" +
    ".fw-lb__cap{max-width:70ch;margin:0;font:400 14px/1.5 Inter,Arial,sans-serif;color:#FAF8F4;text-align:center}" +
    ".fw-lb__cap:empty{display:none}" +
    ".fw-lb__close{position:fixed;top:16px;right:16px;z-index:1;display:grid;place-items:center;width:48px;height:48px;margin:0;padding:0;border:0;border-radius:50%;background:#FAF8F4;color:#1A1A1A;cursor:pointer;box-shadow:0 8px 20px -8px rgb(0 0 0 / 0.5);transition:background-color 160ms ease}" +
    ".fw-lb__close:hover{background:#EFACBA}" +
    ".fw-lb__close:focus-visible{outline:3px solid #FBC522;outline-offset:3px}" +
    ".fw-lb__close svg{display:block;width:20px;height:20px}" +
    // Gallery photos (.fw-lb--set): previous / next at the sides, every photo as a thumbnail below
    ".fw-lb__nav,.fw-lb__thumbs{display:none}" +
    ".fw-lb--set{padding:72px 88px 120px;overflow:hidden}" +
    ".fw-lb--set .fw-lb__img{max-height:calc(100vh - 200px);max-height:calc(100dvh - 200px);touch-action:pan-y pinch-zoom}" +
    ".fw-lb--set .fw-lb__nav{position:fixed;top:calc(50% - 48px);z-index:1;display:grid;place-items:center;width:48px;height:48px;margin:0;padding:0;border:0;border-radius:50%;background:#FAF8F4;color:#1A1A1A;cursor:pointer;box-shadow:0 8px 20px -8px rgb(0 0 0 / 0.5);transition:background-color 160ms ease}" +
    ".fw-lb__nav--prev{left:20px}.fw-lb__nav--next{right:20px}" +
    ".fw-lb__nav:focus-visible,.fw-lb__thumb:focus-visible{outline:3px solid #FBC522;outline-offset:2px}" +
    ".fw-lb__nav svg{display:block;width:22px;height:22px}" +
    ".fw-lb--set .fw-lb__thumbs{position:fixed;left:0;right:0;bottom:0;display:flex;gap:8px;padding:12px 16px 20px;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:none}" +
    ".fw-lb__thumbs::-webkit-scrollbar{display:none}" +
    ".fw-lb__thumb{flex:none;width:88px;height:64px;margin:0;padding:0;border:0;border-radius:8px;background:#FAF8F4;overflow:hidden;opacity:.55;cursor:pointer;transition:opacity 160ms ease}" +
    ".fw-lb__thumb:first-child{margin-left:auto}.fw-lb__thumb:last-child{margin-right:auto}" +
    ".fw-lb__thumb img{display:block;width:100%;height:100%;object-fit:cover}" +
    ".fw-lb__thumb:focus-visible,.fw-lb__thumb[aria-current]{opacity:1}" +
    ".fw-lb__thumb[aria-current]{box-shadow:0 0 0 3px #EFACBA}" +
    "@media (hover:hover){.fw-lb__nav:hover{background:#EFACBA}.fw-lb__thumb:hover{opacity:1}}" +
    "@media (max-width:640px){.fw-lb--set{padding:72px 12px 104px}.fw-lb--set .fw-lb__img{max-height:calc(100vh - 184px);max-height:calc(100dvh - 184px)}.fw-lb--set .fw-lb__nav{top:calc(50% - 38px);width:44px;height:44px}.fw-lb__nav--prev{left:8px}.fw-lb__nav--next{right:8px}.fw-lb__thumb{width:72px;height:54px}}" +
    "@media (prefers-reduced-motion:no-preference){.fw-lb[open] .fw-lb__fig{animation:fw-lb-in 220ms cubic-bezier(.215,.61,.355,1)}.fw-lb[open]::backdrop{animation:fw-lb-fade 220ms ease}}" +
    "@keyframes fw-lb-in{from{opacity:0;transform:scale(.96)}to{opacity:1;transform:none}}" +
    "@keyframes fw-lb-fade{from{opacity:0}to{opacity:1}}";
  // Never a preview inside these (the link or control wins), nor for the site frame and logos
  var SKIP = "a,button,label,summary,select,[data-no-zoom],.site-header,.site-footer,.menu,.fw-lb,.logo,.tools,.share";
  var MIN_W = 96, MIN_H = 64;
  // Photos inside one of these open as a set, with previous / next and thumbnails
  var SET = ".mgrid,.srows,.pmarquee,.hr-photos";

  function isSvg(img) { var s = img.getAttribute("src") || ""; return /\.svg(\?|#|$)/i.test(s) || /^data:image\/svg/i.test(s); }
  function eligible(img) { return !!img && img.tagName === "IMG" && !isSvg(img) && !img.closest(SKIP); }
  function bigEnough(img) { var r = img.getBoundingClientRect(); return r.width >= MIN_W && r.height >= MIN_H; }
  // The largest file the image offers (its srcset's widest candidate), else what it shows now
  function largest(img) {
    var best = img.currentSrc || img.src, bestW = 0;
    (img.getAttribute("srcset") || "").split(",").forEach(function (c) {
      var p = c.trim().split(/\s+/), w = parseInt(p[1], 10);
      if (p[0] && /w$/.test(p[1] || "") && w > bestW) { bestW = w; best = p[0]; }
    });
    return best;
  }
  // The smallest one, for the thumbnails
  function smallest(img) {
    var best = img.currentSrc || img.src, bestW = Infinity;
    (img.getAttribute("srcset") || "").split(",").forEach(function (c) {
      var p = c.trim().split(/\s+/), w = parseInt(p[1], 10);
      if (p[0] && /w$/.test(p[1] || "") && w < bestW) { bestW = w; best = p[0]; }
    });
    return best;
  }
  // Every photo of the gallery an image belongs to, each once; [] for an image on its own
  function setOf(img) {
    var box = img.closest(SET), seen = {}, list = [];
    if (!box) return list;
    var imgs = [].slice.call(box.querySelectorAll("img")), rows = box.querySelectorAll(".srows__row");
    // The homepage deals its photos across the rows in turn: read them back in the gallery's own order
    if (rows.length > 1) {
      var lists = [].map.call(rows, function (r) { return [].slice.call(r.querySelectorAll("img")); });
      var longest = Math.max.apply(null, lists.map(function (l) { return l.length; }));
      imgs = [];
      for (var i = 0; i < longest; i++) lists.forEach(function (l) { if (l[i]) imgs.push(l[i]); });
    }
    imgs.forEach(function (el) {
      var src = largest(el);
      if (!eligible(el) || seen[src]) return;
      seen[src] = true;
      list.push({ src: src, thumb: smallest(el), alt: el.alt || "" });
    });
    return list.length > 1 ? list : [];
  }
  function captionOf(img) {
    var fig = img.closest("figure"), cap = fig && fig.querySelector("figcaption");
    return (cap && cap.textContent.trim()) || "";
  }

  function attach(root) {
    var doc = root.ownerDocument || root, isDoc = root === doc, lb, shown, opener, lockWas, strip, set = [], at = 0;
    function hasStyle() { return isDoc ? doc.getElementById("fw-lb-style") : root.querySelector("style[data-fw-lb]"); }
    // Built on first use, and again if the page replaced it (the embed re-renders its root)
    function ensure() {
      if (!hasStyle()) {
        var st = doc.createElement("style");
        st.setAttribute("data-fw-lb", "");
        if (isDoc) st.id = "fw-lb-style";
        st.textContent = CSS;
        (isDoc ? doc.head : root).appendChild(st);
      }
      if (lb && lb.isConnected) return lb;
      lb = doc.createElement("dialog");
      lb.className = "fw-lb";
      lb.setAttribute("aria-label", "Image preview");
      lb.innerHTML = "<button class=\"fw-lb__close\" type=\"button\" aria-label=\"Close image preview\">" +
        "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.4\" stroke-linecap=\"round\"><path d=\"M6 6l12 12M18 6L6 18\"/></svg></button>" +
        "<figure class=\"fw-lb__fig\"><img class=\"fw-lb__img\" alt=\"\"><figcaption class=\"fw-lb__cap\"></figcaption></figure>" +
        "<button class=\"fw-lb__nav fw-lb__nav--prev\" type=\"button\" aria-label=\"Previous photo\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M15 5l-7 7 7 7\"/></svg></button>" +
        "<button class=\"fw-lb__nav fw-lb__nav--next\" type=\"button\" aria-label=\"Next photo\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M9 5l7 7-7 7\"/></svg></button>" +
        "<div class=\"fw-lb__thumbs\" role=\"group\" aria-label=\"All photos\"></div>";
      shown = lb.querySelector(".fw-lb__img");
      lb.querySelector(".fw-lb__close").addEventListener("click", close);
      strip = lb.querySelector(".fw-lb__thumbs");
      lb.querySelector(".fw-lb__nav--prev").addEventListener("click", function () { go(at - 1); });
      lb.querySelector(".fw-lb__nav--next").addEventListener("click", function () { go(at + 1); });
      strip.addEventListener("click", function (e) {
        var t = e.target.closest(".fw-lb__thumb");
        if (t) go([].indexOf.call(strip.children, t));
      });
      lb.addEventListener("keydown", function (e) {
        if (!set.length || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
        e.preventDefault();
        go(at + (e.key === "ArrowRight" ? 1 : -1));
      });
      // Swipe the photo sideways on touch screens
      var x0 = null, y0 = 0;
      shown.addEventListener("touchstart", function (e) { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; y0 = e.touches[0].clientY; }, { passive: true });
      shown.addEventListener("touchend", function (e) {
        if (x0 === null || !set.length) return;
        var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
        x0 = null;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) go(at + (dx < 0 ? 1 : -1));
      }, { passive: true });
      // A click anywhere except the caption and the gallery controls closes it (the dialog's own area is the backdrop)
      lb.addEventListener("click", function (e) { if (!e.target.closest(".fw-lb__cap,.fw-lb__nav,.fw-lb__thumbs")) close(); });
      lb.addEventListener("close", function () {
        doc.documentElement.style.overflow = lockWas || "";
        shown.removeAttribute("src");
        strip.textContent = "";
        set = [];
        if (opener && opener.isConnected && opener.focus) opener.focus({ preventScroll: true });
      });
      (isDoc ? doc.body : root).appendChild(lb);
      return lb;
    }
    function close() {
      if (!lb || !lb.hasAttribute("open")) return;
      if (typeof lb.close === "function") lb.close();
      else { lb.removeAttribute("open"); lb.dispatchEvent(new Event("close")); }
    }
    // Show photo i of the open gallery (past the last comes the first)
    function go(i, first) {
      at = (i + set.length) % set.length;
      // The photo on show stays until the next one has loaded, so the frame is never blank
      var p = set[at], next = new Image();
      function swap() { if (set[at] !== p) return; shown.src = p.src; shown.alt = p.alt; }
      next.src = p.src;
      if (first || !next.decode) swap(); else next.decode().then(swap, swap);
      [].forEach.call(strip.children, function (t, n) {
        if (n === at) t.setAttribute("aria-current", "true"); else t.removeAttribute("aria-current");
      });
      var t = strip.children[at], calm = first || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
      strip.scrollTo({ left: t.offsetLeft - (strip.clientWidth - t.offsetWidth) / 2, behavior: calm ? "auto" : "smooth" });
      // The neighbours load ahead, so the next step is immediate
      [at + 1, at - 1].forEach(function (n) { new Image().src = set[(n + set.length) % set.length].src; });
    }
    function thumb(p, i) {
      var b = doc.createElement("button"), im = doc.createElement("img");
      b.type = "button";
      b.className = "fw-lb__thumb";
      b.setAttribute("aria-label", "Photo " + (i + 1) + " of " + set.length);
      im.loading = "lazy";
      im.alt = "";
      im.src = p.thumb;
      b.appendChild(im);
      strip.appendChild(b);
    }
    function open(img) {
      ensure();
      opener = img;
      set = setOf(img);
      strip.textContent = "";
      set.forEach(thumb);
      lb.classList.toggle("fw-lb--set", !!set.length);
      shown.src = largest(img);
      shown.alt = img.alt || "";
      lb.querySelector(".fw-lb__cap").textContent = set.length ? "" : captionOf(img); // galleries: no caption
      if (!lb.hasAttribute("open")) lockWas = doc.documentElement.style.overflow;
      doc.documentElement.style.overflow = "hidden";
      if (typeof lb.showModal === "function") lb.showModal(); else lb.setAttribute("open", "");
      lb.querySelector(".fw-lb__close").focus({ preventScroll: true });
      if (set.length) go(set.map(function (p) { return p.src; }).indexOf(largest(img)), true);
    }

    root.addEventListener("click", function (e) {
      var img = e.target.closest && e.target.closest("img");
      if (!eligible(img) || !bigEnough(img)) return;
      e.preventDefault();
      open(img);
    });
    // The zoom cursor appears on the images that open a preview
    root.addEventListener("pointerover", function (e) {
      var img = e.target.closest && e.target.closest("img");
      if (img && !img.classList.contains("fw-zoom") && eligible(img) && bigEnough(img)) img.classList.add("fw-zoom");
    });
    // Keyboard: figure and cover images can be focused, and Enter or Space opens them
    root.addEventListener("keydown", function (e) {
      if ((e.key === "Enter" || e.key === " ") && e.target.tagName === "IMG" && e.target.classList.contains("fw-zoom") && eligible(e.target)) { e.preventDefault(); open(e.target); }
    });
    function mark(scope) {
      [].forEach.call(scope.querySelectorAll("figure img, .article__cover img"), function (img) {
        if (img.hasAttribute("tabindex") || !eligible(img) || img.classList.contains("fw-lb__img")) return;
        img.classList.add("fw-zoom");
        img.setAttribute("tabindex", "0");
        img.setAttribute("role", "button");
        img.setAttribute("aria-label", "View larger: " + (img.alt || captionOf(img) || "image"));
      });
    }
    if (!hasStyle()) ensure();
    mark(root);
    // Content put in later (GHL live sections, search results, the embed's routes) is marked too
    if (window.MutationObserver) {
      var queued = false;
      new MutationObserver(function () {
        if (queued) return;
        queued = true;
        requestAnimationFrame(function () { queued = false; if (!hasStyle()) ensure(); mark(root); });
      }).observe(isDoc ? doc.body : root, { childList: true, subtree: true });
    }
  }

  window.FWLightbox = { attach: attach };
  // The GHL Resources embed attaches to its own shadow root instead
  if (window.FW_LIGHTBOX_MANUAL) return;
  if (document.body) attach(document);
  else document.addEventListener("DOMContentLoaded", function () { attach(document); });
})();
/* fw-lightbox:end */

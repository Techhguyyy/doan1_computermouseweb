/* Chuột Tốt — phần dùng chung: giao diện, giỏ hàng, yêu thích, sản phẩm. */
(function () {
    "use strict";

    const THEME_KEY = "do-tot-theme";
    const CART_KEY = "do-tot-cart";
    const FAV_KEY = "do-tot-favorites";
    const root = document.documentElement;
    const themeMeta = document.querySelector('meta[name="theme-color"]');

    const safeParse = (raw, fallback) => {
        try {
            const value = JSON.parse(raw);
            return value == null ? fallback : value;
        } catch (error) {
            return fallback;
        }
    };

    const readCart = () => {
        const items = safeParse(localStorage.getItem(CART_KEY) || "[]", []);
        return Array.isArray(items) ? items.filter((item) => item && item.name) : [];
    };

    const readFavs = () => {
        const items = safeParse(localStorage.getItem(FAV_KEY) || "[]", []);
        return Array.isArray(items) ? items : [];
    };

    const formatPrice = (value) => Number(value || 0).toLocaleString("vi-VN") + "đ";

    const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (character) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[character]));

    /* ---------- Theme ---------- */
    const syncTheme = () => {
        const isDark = root.dataset.theme === "dark";
        document.querySelectorAll(".theme-toggle").forEach((button) => {
            button.setAttribute("aria-pressed", String(isDark));
            button.setAttribute("aria-label", isDark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối");
            button.title = isDark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối";
        });
        if (themeMeta) themeMeta.content = isDark ? "#0E1013" : "#F5F6F7";
    };

    document.querySelectorAll(".theme-toggle").forEach((button) => {
        button.addEventListener("click", () => {
            const isDark = root.dataset.theme !== "dark";
            root.dataset.theme = isDark ? "dark" : "light";
            localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
            syncTheme();
        });
    });
    syncTheme();

    /* ---------- Header ---------- */
    const header = document.querySelector(".site-header");
    if (header) {
        const onScroll = () => header.setAttribute("data-scrolled", String(window.scrollY > 8));
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
    }

    const searchToggle = document.querySelector(".search-toggle");
    const mobileSearch = document.querySelector("#mobile-search");
    if (searchToggle && mobileSearch) {
        const setSearchOpen = (open) => {
            searchToggle.setAttribute("aria-expanded", String(open));
            searchToggle.setAttribute("aria-label", open ? "Đóng ô tìm kiếm" : "Mở ô tìm kiếm");
            mobileSearch.hidden = !open;
            if (open) {
                const input = mobileSearch.querySelector("input");
                if (input) input.focus();
            }
        };
        searchToggle.addEventListener("click", () => {
            setSearchOpen(searchToggle.getAttribute("aria-expanded") !== "true");
        });
        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape" && searchToggle.getAttribute("aria-expanded") === "true") {
                setSearchOpen(false);
                searchToggle.focus();
            }
        });
    }

    /* ---------- Cart ---------- */
    const bagCounts = Array.from(document.querySelectorAll(".bag-count"));

    const cartCount = () => readCart().reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);

    const updateBadge = (pulse) => {
        const total = cartCount();
        bagCounts.forEach((badge) => {
            badge.textContent = String(total);
            badge.dataset.empty = String(total === 0);
            const link = badge.closest("a");
            if (link) link.setAttribute("aria-label", total ? "Mở giỏ hàng, " + total + " sản phẩm" : "Mở giỏ hàng");
            if (pulse && total > 0) {
                badge.dataset.pulse = "true";
                window.setTimeout(() => { delete badge.dataset.pulse; }, 420);
            }
        });
    };

    const setCart = (items, pulse) => {
        localStorage.setItem(CART_KEY, JSON.stringify(items));
        updateBadge(pulse);
        document.dispatchEvent(new CustomEvent("shop:cartchange"));
    };

    const addToCart = (item) => {
        if (!item || !item.name) return;
        const price = Number(item.price);
        if (!Number.isFinite(price)) return;
        const cart = readCart();
        const existing = cart.find((entry) => entry.name === item.name);
        if (existing) {
            existing.quantity = Math.min(99, (Number(existing.quantity) || 0) + 1);
        } else {
            cart.push({ name: item.name, price, image: item.image || "", quantity: 1 });
        }
        setCart(cart, true);
    };

    /* ---------- Favorites ---------- */
    const favoriteName = (button) => {
        if (button.dataset.name) return button.dataset.name;
        const card = button.closest(".card");
        const heading = card ? card.querySelector("h3") : null;
        return heading ? heading.textContent.trim() : "";
    };

    const syncFavorites = (scope) => {
        const favs = readFavs();
        (scope || document).querySelectorAll(".fav").forEach((button) => {
            const name = favoriteName(button);
            if (!name) return;
            button.dataset.name = name;
            const active = favs.includes(name);
            button.setAttribute("aria-pressed", String(active));
            button.setAttribute("aria-label", (active ? "Bỏ yêu thích " : "Yêu thích ") + name);
        });
    };

    const toggleFavorite = (button) => {
        const name = favoriteName(button);
        if (!name) return;
        const active = !readFavs().includes(name);
        const next = readFavs().filter((item) => item !== name);
        if (active) next.push(name);
        localStorage.setItem(FAV_KEY, JSON.stringify(next));
        syncFavorites();
    };

    /* ---------- Delegated actions ---------- */
    document.addEventListener("click", (event) => {
        const target = event.target instanceof Element ? event.target : null;
        if (!target) return;

        const addButton = target.closest(".add-cart");
        if (addButton) {
            const card = addButton.closest(".card");
            const image = card ? card.querySelector(".thumb img") : null;
            addToCart({
                name: addButton.dataset.name,
                price: addButton.dataset.price,
                image: addButton.dataset.image || (image ? image.currentSrc || image.src : "")
            });
            const label = addButton.querySelector("span");
            if (label) {
                if (!addButton.dataset.label) addButton.dataset.label = label.textContent;
                addButton.classList.add("is-added");
                label.textContent = "Đã thêm";
                window.setTimeout(() => {
                    addButton.classList.remove("is-added");
                    label.textContent = addButton.dataset.label || "Thêm vào giỏ";
                }, 1400);
            }
            return;
        }

        const favButton = target.closest(".fav");
        if (favButton) toggleFavorite(favButton);
    });

    /* ---------- Coupon ---------- */
    const coupon = document.querySelector(".coupon[data-copy]");
    if (coupon) {
        const hint = coupon.querySelector(".coupon-hint");
        const code = coupon.dataset.copy;
        coupon.addEventListener("click", async () => {
            try {
                await navigator.clipboard.writeText(code);
                if (hint) hint.textContent = "Đã sao chép mã";
            } catch (error) {
                if (hint) hint.textContent = "Mã: " + code;
            }
            window.setTimeout(() => {
                if (hint) hint.textContent = "Nhấn để sao chép";
            }, 2200);
        });
    }

    /* ---------- Product rendering ---------- */
    const star = '<svg class="i" aria-hidden="true"><use href="#i-star"/></svg>';
    const stars = '<span class="stars" role="img" aria-label="5 trên 5 sao">' + star.repeat(5) + "</span>";

    const productImage = (photo, width, height) => {
        const w = width || 720;
        const h = height || 540;
        return "https://images.unsplash.com/" + photo + "?auto=format&fit=crop&w=" + w + "&h=" + h + "&q=80";
    };

    const productLink = (name) => "chuotmaytinh.html?q=" + encodeURIComponent(name);

    const productCard = (product) => {
        const name = escapeHTML(product.name);
        const sale = String(product.badge || "").trim().startsWith("-");
        const oldPrice = Number(product.old) > Number(product.price)
            ? '<s class="price-old">' + formatPrice(product.old) + "</s>"
            : "";
        const rating = Number(product.reviews) > 0
            ? '<p class="rating">' + stars + "<span>" + Number(product.reviews) + " đánh giá</span></p>"
            : '<p class="rating"><span>Chưa có đánh giá</span></p>';
        return [
            '<article class="card">',
            '<div class="thumb">',
            product.badge ? '<span class="tag' + (sale ? " sale" : "") + '">' + escapeHTML(product.badge) + "</span>" : "",
            '<button class="fav" type="button" aria-pressed="false" aria-label="Yêu thích ' + name + '" data-name="' + name + '">',
            '<svg class="i" aria-hidden="true"><use href="#i-heart"/></svg>',
            "</button>",
            '<img src="' + productImage(product.photo) + '" alt="Chuột ' + name + '" width="720" height="540" loading="lazy" decoding="async">',
            "</div>",
            '<div class="card-body">',
            rating,
            '<h3><a href="' + productLink(product.name) + '">' + name + "</a></h3>",
            '<p class="price-row"><span class="price">' + formatPrice(product.price) + "</span>" + oldPrice + "</p>",
            '<p class="card-note">' + escapeHTML(product.installment || "") + "</p>",
            '<button class="add-cart" type="button" data-name="' + name + '" data-price="' + Number(product.price) + '" data-image="' + productImage(product.photo) + '" aria-label="Thêm ' + name + ' vào giỏ">',
            '<svg class="i" aria-hidden="true"><use href="#i-plus"/></svg><span>Thêm vào giỏ</span>',
            "</button>",
            "</div>",
            "</article>"
        ].join("");
    };

    const productGrid = (products) => products.map(productCard).join("");

    /* ---------- Footer ---------- */
    document.querySelectorAll("#year").forEach((node) => {
        node.textContent = String(new Date().getFullYear());
    });

    /* ---------- Boot ---------- */
    updateBadge(false);
    syncFavorites();

    window.addEventListener("storage", (event) => {
        if (event.key === CART_KEY) {
            updateBadge(false);
            document.dispatchEvent(new CustomEvent("shop:cartchange"));
        }
        if (event.key === FAV_KEY) syncFavorites();
    });

    window.Shop = {
        CART_KEY,
        FAV_KEY,
        THEME_KEY,
        readCart,
        readFavs,
        cartCount,
        addToCart,
        setCart,
        updateBadge,
        syncFavorites,
        formatPrice,
        escapeHTML,
        productImage,
        productLink,
        productCard,
        productGrid
    };
})();

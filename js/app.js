
"use strict";

import { auth, db } from "../firebase-config.js";

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js";

import {
  doc,
  setDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";

document.addEventListener("DOMContentLoaded", () => {
  const toast = document.getElementById("toast");
  const modal = document.getElementById("shareModal");
  const search = document.getElementById("globalSearch");
  const movieCards = [...document.querySelectorAll(".movie-card")];

  let activeFilter = "All";
  let toastTimer;
  let currentUser = null;
  let authMode = "login";

  const pageContent = {
    home: {
      title: 'Stories worth <span>sharing.</span>',
      subtitle: "Discover something incredible. Bring everyone along."
    },
    explore: {
      title: 'Explore <span>cinema.</span>',
      subtitle: "Discover films, creative work and stories from around the world."
    },
    channels: {
      title: 'Find your <span>community.</span>',
      subtitle: "Discover channels built around the stories you love."
    },
    groups: {
      title: 'Your people. <span>Your space.</span>',
      subtitle: "Connect with communities and discuss the stories that matter."
    },
    watch: {
      title: 'Together is <span>better.</span>',
      subtitle: "Create a shared viewing room and invite your friends."
    },
    saved: {
      title: 'Your personal <span>collection.</span>',
      subtitle: "Keep the stories you want to return to."
    },
    history: {
      title: 'Pick up where <span>you left off.</span>',
      subtitle: "Your recently watched stories will appear here."
    }
  };

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
      toast.classList.remove("show");
    }, 3500);
  }

  function navigate(page) {
    const content = pageContent[page];
    if (!content) return;

    document.querySelectorAll(".nav-link,.mobile-nav button")
      .forEach(button => {
        button.classList.toggle(
          "active",
          button.dataset.page === page
        );
      });

    document.getElementById("pageTitle").innerHTML = content.title;
    document.getElementById("pageSubtitle").textContent = content.subtitle;

    if (page === "watch") {
      showToast("Watch rooms are coming in a future VYBIX update.");
    } else if (page === "channels" || page === "groups") {
      showToast("Community discovery is currently showing preview content.");
    } else if (page === "saved" || page === "history") {
      if (!currentUser) {
        showToast("Sign in to access your personal library.");
        openAuthModal();
      } else {
        showToast("Your personal library is being connected.");
      }
    }

    if (page === "explore") {
      document.getElementById("featuredSection").scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  document.querySelectorAll("[data-page]").forEach(button => {
    button.addEventListener("click", () => {
      navigate(button.dataset.page);
    });
  });

  function applyMovieFilters() {
    const query = search.value.trim().toLowerCase();

    movieCards.forEach(card => {
      const matchesCategory =
        activeFilter === "All" ||
        card.dataset.category === activeFilter;

      const matchesSearch =
        !query ||
        card.textContent.toLowerCase().includes(query);

      card.hidden = !(matchesCategory && matchesSearch);
    });
  }

  document.querySelectorAll(".filter-chip").forEach(chip => {
    chip.addEventListener("click", () => {
      document.querySelectorAll(".filter-chip").forEach(item => {
        item.classList.remove("active");
      });

      chip.classList.add("active");
      activeFilter = chip.dataset.filter;

      applyMovieFilters();
    });
  });

  search.addEventListener("input", applyMovieFilters);

  document.querySelectorAll(".save-button").forEach(button => {
    button.addEventListener("click", () => {
      if (!currentUser) {
        showToast("Sign in before saving titles.");
        openAuthModal();
        return;
      }

      const saved = button.classList.toggle("saved");

      button.textContent = saved ? "♥" : "♡";
      button.setAttribute("aria-pressed", String(saved));

      showToast(
        saved
          ? "Added to your preview collection."
          : "Removed from your preview collection."
      );
    });
  });

  document.querySelectorAll(".join-button").forEach(button => {
    button.addEventListener("click", () => {
      if (!currentUser) {
        showToast("Sign in to join communities.");
        openAuthModal();
        return;
      }

      const joined = button.classList.toggle("joined");
      button.textContent = joined ? "Joined" : "Join";

      showToast(
        joined
          ? "Community added to your preview."
          : "Community removed from your preview."
      );
    });
  });

  document.querySelectorAll("[data-filter-jump]").forEach(button => {
    button.addEventListener("click", () => {
      const target = button.dataset.filterJump;
      const chip = document.querySelector(
        `.filter-chip[data-filter="${target}"]`
      );

      if (chip) chip.click();

      document.getElementById("featuredSection").scrollIntoView({
        behavior: "smooth"
      });
    });
  });

  // SHARE PREVIEW

  document.getElementById("openShare").addEventListener("click", () => {
    if (!currentUser) {
      showToast("Sign in before sharing content.");
      openAuthModal();
      return;
    }

    modal.classList.add("open");
    document.getElementById("shareTitle").focus();
  });

  document.getElementById("closeShare").addEventListener("click", () => {
    modal.classList.remove("open");
  });

  modal.addEventListener("click", event => {
    if (event.target === modal) {
      modal.classList.remove("open");
    }
  });

  document.getElementById("shareForm").addEventListener("submit", event => {
    event.preventDefault();

    const title = document.getElementById("shareTitle").value.trim();
    const url = document.getElementById("shareUrl").value.trim();

    if (!title || !url) {
      showToast("Please complete the required fields.");
      return;
    }

    modal.classList.remove("open");
    event.target.reset();

    showToast("Share preview received. Nothing has been published.");
  });

  // AUTHENTICATION INTERFACE

  const authModal = document.createElement("div");

  authModal.className = "modal-backdrop";
  authModal.id = "authModal";
  authModal.setAttribute("role", "dialog");
  authModal.setAttribute("aria-modal", "true");

  authModal.innerHTML = `
    <div class="modal auth-modal">
      <button class="modal-close" id="closeAuth" aria-label="Close">×</button>

      <div class="eyebrow">WELCOME TO VYBIX</div>

      <h2 id="authHeading">Your world of <span>stories.</span></h2>

      <p id="authDescription">
        Sign in to connect with the VYBIX community.
      </p>

      <form id="authForm">
        <div id="nameField" hidden>
          <label for="authName">Display name</label>
          <input
            id="authName"
            type="text"
            placeholder="Your name"
            autocomplete="name"
          >
        </div>

        <label for="authEmail">Email address</label>
        <input
          id="authEmail"
          type="email"
          placeholder="name@example.com"
          autocomplete="email"
          required
        >

        <label for="authPassword">Password</label>
        <input
          id="authPassword"
          type="password"
          placeholder="Enter your password"
          autocomplete="current-password"
          minlength="6"
          required
        >

        <button class="button-primary modal-submit" type="submit" id="authSubmit">
          Sign in
        </button>
      </form>

      <p id="authSwitch" style="margin-top:18px;text-align:center;">
        New to VYBIX?
        <button type="button" id="switchAuth"
          style="background:none;border:0;color:inherit;text-decoration:underline;cursor:pointer;">
          Create an account
        </button>
      </p>

      <div id="accountActions" hidden>
        <button class="button-primary modal-submit" id="logoutButton" type="button">
          Sign out
        </button>
      </div>

      <p class="modal-footnote" id="authMessage" aria-live="polite">
        Your account is protected by Firebase Authentication.
      </p>
    </div>
  `;

  document.body.appendChild(authModal);

  const authForm = document.getElementById("authForm");
  const authHeading = document.getElementById("authHeading");
  const authDescription = document.getElementById("authDescription");
  const authSubmit = document.getElementById("authSubmit");
  const authMessage = document.getElementById("authMessage");
  const nameField = document.getElementById("nameField");
  const authSwitch = document.getElementById("authSwitch");
  const accountActions = document.getElementById("accountActions");

  function openAuthModal() {
    authModal.classList.add("open");
    updateAuthInterface();

    if (!currentUser) {
      document.getElementById("authEmail").focus();
    }
  }

  function closeAuthModal() {
    authModal.classList.remove("open");
  }

  function updateAuthInterface() {
    const loggedIn = Boolean(currentUser);

    authForm.hidden = loggedIn;
    authSwitch.hidden = loggedIn;
    accountActions.hidden = !loggedIn;

    if (loggedIn) {
      authHeading.innerHTML = 'Welcome back, <span>creator.</span>';
      authDescription.textContent =
        `Signed in as ${currentUser.email}`;

      authMessage.textContent =
        "Your VYBIX account is active.";

      return;
    }

    authHeading.innerHTML = 'Your world of <span>stories.</span>';

    authDescription.textContent =
      authMode === "register"
        ? "Create your VYBIX account."
        : "Sign in to connect with the VYBIX community.";

    nameField.hidden = authMode !== "register";

    authSubmit.textContent =
      authMode === "register"
        ? "Create account"
        : "Sign in";

    document.getElementById("authPassword").autocomplete =
      authMode === "register" ? "new-password" : "current-password";

    authMessage.textContent =
      "Your account is protected by Firebase Authentication.";
  }

  document.getElementById("closeAuth").addEventListener(
    "click",
    closeAuthModal
  );

  authModal.addEventListener("click", event => {
    if (event.target === authModal) closeAuthModal();
  });

  authSwitch.addEventListener("click", () => {
    authMode = authMode === "login" ? "register" : "login";

    authSwitch.innerHTML =
      authMode === "register"
        ? 'Already have an account? <button type="button" id="switchAuth" style="background:none;border:0;color:inherit;text-decoration:underline;cursor:pointer;">Sign in</button>'
        : 'New to VYBIX? <button type="button" id="switchAuth" style="background:none;border:0;color:inherit;text-decoration:underline;cursor:pointer;">Create an account</button>';

    // Reattach the switch action after updating its content.
    authSwitch.querySelector("button").addEventListener("click", () => {
      authMode = authMode === "login" ? "register" : "login";
      updateAuthInterface();
    });

    updateAuthInterface();
  });

  authForm.addEventListener("submit", async event => {
    event.preventDefault();

    const email = document.getElementById("authEmail").value.trim();
    const password = document.getElementById("authPassword").value;
    const displayName = document.getElementById("authName").value.trim();

    authSubmit.disabled = true;
    authSubmit.textContent = "Please wait...";
    authMessage.textContent = "Connecting securely...";

    try {
      if (authMode === "register") {
        if (!displayName) {
          throw new Error("Please enter your display name.");
        }

        const result = await createUserWithEmailAndPassword(
          auth,
          email,
          password
        );

        await updateProfile(result.user, {
          displayName
        });

        await setDoc(doc(db, "users", result.user.uid), {
          uid: result.user.uid,
          displayName,
          email,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });

        showToast("Your VYBIX account has been created.");
      } else {
        await signInWithEmailAndPassword(auth, email, password);

        showToast("Welcome back to VYBIX.");
      }

      authForm.reset();
      closeAuthModal();

    } catch (error) {
      console.error("VYBIX authentication error:", error);

      const messages = {
        "auth/email-already-in-use": "This email already has an account.",
        "auth/invalid-email": "Please enter a valid email address.",
        "auth/invalid-credential": "Incorrect email or password.",
        "auth/weak-password": "Choose a stronger password.",
        "auth/network-request-failed": "Network connection failed. Try again.",
        "auth/too-many-requests": "Too many attempts. Please try again later.",
        "permission-denied": "Firestore denied the profile save. Check the database security rules."
      };

      authMessage.textContent =
        messages[error.code] ||
        error.message ||
        "Something went wrong. Please try again.";

    } finally {
      authSubmit.disabled = false;
      updateAuthInterface();
    }
  });

  document.getElementById("logoutButton").addEventListener("click", async () => {
    try {
      await signOut(auth);
      closeAuthModal();
      showToast("You have signed out of VYBIX.");
    } catch (error) {
      console.error(error);
      showToast("Unable to sign out. Please try again.");
    }
  });

  // UPDATE ACCOUNT DISPLAY

  function updateAccountDisplay(user) {
    const profileButton = document.querySelector(".profile-button");
    const profileName = profileButton.querySelector(".profile-copy strong");
    const profileStatus = profileButton.querySelector(".profile-copy small");
    const avatar = profileButton.querySelector(".avatar");
    const topAvatar = document.querySelector(".top-avatar");

    if (user) {
      const name = user.displayName || user.email.split("@")[0];
      const initial = name.charAt(0).toUpperCase();

      profileName.textContent = name;
      profileStatus.textContent = "VYBIX member";
      avatar.textContent = initial;
      topAvatar.textContent = initial;
    } else {
      profileName.textContent = "Guest account";
      profileStatus.textContent = "Sign in to VYBIX";
      avatar.textContent = "G";
      topAvatar.textContent = "G";
    }
  }

  onAuthStateChanged(auth, user => {
    currentUser = user;

    updateAccountDisplay(user);
    updateAuthInterface();
  });

  document.querySelector(".profile-button").addEventListener("click", () => {
    openAuthModal();
  });

  document.querySelector(".notification-button").addEventListener("click", () => {
    showToast("You're all caught up in this preview.");
  });

  // KEYBOARD SHORTCUTS

  document.addEventListener("keydown", event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      search.focus();
    }

    if (event.key === "Escape") {
      modal.classList.remove("open");
      closeAuthModal();
    }
  });

  document.querySelectorAll(".movie-art").forEach(button => {
    button.addEventListener("click", () => {
      const title = button.closest(".movie-card")
        .querySelector("h3").textContent;

      showToast(
        `${title} is a preview title. Film details will appear when content is connected.`
      );
    });
  });
});

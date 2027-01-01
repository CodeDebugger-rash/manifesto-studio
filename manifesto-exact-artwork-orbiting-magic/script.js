import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js";
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://tdsfrjmgrsrfuqbbywge.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_YG1AeF3GOacyS3BPfp87IQ_YM6b0HbK";

const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);
// Full-page image remains the exact supplied artwork. This transparent Three.js layer
// adds endlessly orbiting sparks and fine golden light trails around the figure.
const canvas = document.querySelector("#webgl");
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.1, 100);
camera.position.set(0, 0, 12);

const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.setClearColor(0x000000, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const orbitRoot = new THREE.Group();
scene.add(orbitRoot);

const gold = new THREE.Color("#ffe7b6");
const roseGold = new THREE.Color("#ffd0e4");
const warmWhite = new THREE.Color("#fff7e9");

// A set of thin elliptical rings at different depths. Their rotation makes the
// orbiting paths feel spatial rather than like flat circular overlays.
const ringGroup = new THREE.Group();
orbitRoot.add(ringGroup);
const ringMaterials = [
  new THREE.LineBasicMaterial({ color: 0xffdba0, transparent: true, opacity: 0.20 }),
  new THREE.LineBasicMaterial({ color: 0xffc5dd, transparent: true, opacity: 0.16 }),
  new THREE.LineBasicMaterial({ color: 0xffedc8, transparent: true, opacity: 0.12 })
];
for (let i = 0; i < 5; i++) {
  const curve = new THREE.EllipseCurve(0, 0, 3.1 + i * 0.22, 1.35 + i * 0.13, 0, Math.PI * 2, false, 0);
  const points = curve.getPoints(220).map(p => new THREE.Vector3(p.x, p.y, 0));
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const line = new THREE.LineLoop(geometry, ringMaterials[i % ringMaterials.length]);
  line.rotation.set(0.35 + i * 0.18, 0.18 + i * 0.22, i * 0.62);
  line.userData.phase = i * 0.7;
  ringGroup.add(line);
}

// Particle sprites use a tiny radial canvas texture for soft glowing edges.
const glowCanvas = document.createElement("canvas");
glowCanvas.width = glowCanvas.height = 64;
const ctx = glowCanvas.getContext("2d");
const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
gradient.addColorStop(0, "rgba(255,250,226,1)");
gradient.addColorStop(0.16, "rgba(255,226,174,.95)");
gradient.addColorStop(0.42, "rgba(255,190,213,.35)");
gradient.addColorStop(1, "rgba(255,180,210,0)");
ctx.fillStyle = gradient; ctx.fillRect(0, 0, 64, 64);
const glowTexture = new THREE.CanvasTexture(glowCanvas);

const particleCount = 260;
const particleGeometry = new THREE.BufferGeometry();
const positions = new Float32Array(particleCount * 3);
const colors = new Float32Array(particleCount * 3);
const sizes = new Float32Array(particleCount);
const motion = [];
for (let i = 0; i < particleCount; i++) {
  const orbit = 1.55 + Math.random() * 2.25;
  const angle = Math.random() * Math.PI * 2;
  const speed = (0.12 + Math.random() * 0.32) * (Math.random() < 0.5 ? -1 : 1);
  const vertical = 0.58 + Math.random() * 0.95;
  const depth = (Math.random() - 0.5) * 2.5;
  motion.push({ orbit, angle, speed, vertical, depth, phase: Math.random() * 6.28 });
  positions[i*3] = Math.cos(angle) * orbit;
  positions[i*3+1] = Math.sin(angle) * orbit * vertical;
  positions[i*3+2] = depth;
  const c = Math.random() > 0.72 ? roseGold : (Math.random() > 0.5 ? gold : warmWhite);
  colors[i*3] = c.r; colors[i*3+1] = c.g; colors[i*3+2] = c.b;
  sizes[i] = 0.045 + Math.random() * 0.105;
}
particleGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
particleGeometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
const particleMaterial = new THREE.PointsMaterial({
  size: 0.13, map: glowTexture, vertexColors: true, transparent: true,
  opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true
});
const particles = new THREE.Points(particleGeometry, particleMaterial);
orbitRoot.add(particles);

// Brighter individual sparks, each following a slightly different elliptical orbit.
const sparkGroup = new THREE.Group();
orbitRoot.add(sparkGroup);
const sparkMats = [
  new THREE.SpriteMaterial({ map: glowTexture, color: 0xffe6ad, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
  new THREE.SpriteMaterial({ map: glowTexture, color: 0xffc5dc, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
];
const sparks = [];
for (let i = 0; i < 34; i++) {
  const sprite = new THREE.Sprite(sparkMats[i % 2]);
  const scale = 0.12 + Math.random() * 0.22;
  sprite.scale.set(scale, scale, 1);
  sparkGroup.add(sprite);
  sparks.push({
    sprite, angle: Math.random() * Math.PI * 2,
    radius: 1.65 + Math.random() * 2.05,
    speed: 0.16 + Math.random() * 0.24,
    yScale: 0.48 + Math.random() * 0.52,
    phase: Math.random() * Math.PI * 2,
    depth: (Math.random() - 0.5) * 1.7
  });
}

// A few tiny star-shaped glints that twinkle gently.
const glintGroup = new THREE.Group();
scene.add(glintGroup);
const glints = [];
const glintGeometry = new THREE.OctahedronGeometry(0.035, 0);
for (let i = 0; i < 22; i++) {
  const glint = new THREE.Mesh(glintGeometry, new THREE.MeshBasicMaterial({
    color: i % 3 ? 0xffe8bd : 0xffc9e0, transparent: true, opacity: 0.8
  }));
  glint.position.set((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 6, -1 + Math.random() * 2);
  glint.userData.phase = Math.random() * 6.28;
  glintGroup.add(glint); glints.push(glint);
}

let pointerX = 0, pointerY = 0;
window.addEventListener("pointermove", e => {
  pointerX = (e.clientX / innerWidth - 0.5) * 0.18;
  pointerY = (e.clientY / innerHeight - 0.5) * 0.12;
}, { passive: true });

const clock = new THREE.Clock();
function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const mobile = innerWidth < 700;
  orbitRoot.scale.setScalar(mobile ? 0.68 : 1);
  // The uploaded art places the figure in the middle; keep the orbit centred on her.
  orbitRoot.position.set(0, mobile ? -0.15 : 0, 0);
}
resize();
window.addEventListener("resize", resize);

function animate() {
  requestAnimationFrame(animate);
  const t = clock.getElapsedTime();
  const pos = particleGeometry.attributes.position.array;
  for (let i = 0; i < particleCount; i++) {
    const m = motion[i];
    const a = m.angle + t * m.speed;
    pos[i*3] = Math.cos(a) * m.orbit;
    pos[i*3+1] = Math.sin(a) * m.orbit * m.vertical + Math.sin(t * 0.7 + m.phase) * 0.045;
    pos[i*3+2] = m.depth + Math.sin(t * 0.5 + m.phase) * 0.18;
  }
  particleGeometry.attributes.position.needsUpdate = true;

  sparks.forEach(s => {
    const a = s.angle + t * s.speed;
    s.sprite.position.set(Math.cos(a) * s.radius, Math.sin(a) * s.radius * s.yScale, s.depth + Math.sin(t + s.phase) * 0.22);
    const pulse = 0.8 + (Math.sin(t * 2.1 + s.phase) + 1) * 0.32;
    s.sprite.scale.setScalar((0.13 + 0.12 * (0.5 + Math.sin(s.phase))) * pulse);
    s.sprite.material.opacity = 0.58 + (Math.sin(t * 1.8 + s.phase) + 1) * 0.18;
  });

  ringGroup.rotation.z = Math.sin(t * 0.12) * 0.08;
  ringGroup.rotation.y = Math.sin(t * 0.16) * 0.12;
  ringGroup.rotation.x = 0.18 + Math.sin(t * 0.1) * 0.05;
  orbitRoot.rotation.y += (pointerX - orbitRoot.rotation.y) * 0.018;
  orbitRoot.rotation.x += (pointerY - orbitRoot.rotation.x) * 0.018;
  glints.forEach(g => {
    const pulse = 0.35 + (Math.sin(t * 1.7 + g.userData.phase) + 1) * 0.3;
    g.material.opacity = pulse;
    g.rotation.x += 0.006; g.rotation.y += 0.008;
  });
  renderer.render(scene, camera);
}
animate();


/* VISION BOARD INTERACTIONS */

const addDreamButton = document.querySelector("#addDream");
const board = document.querySelector("#visionBoard");
const feedback = document.querySelector("#boardFeedback");

// =====================================
// SUPABASE DREAM BOARD
// =====================================

let savedDreams = [];

function showEmptyBoard() {
  board.innerHTML = `
    <div class="empty-board" id="emptyBoard">
      <span>✧</span>
      <h3>A blank space, full of possibility.</h3>
      <p>Add your first dream and watch your vision come to life.</p>
    </div>
  `;
}

// LOAD DREAMS FROM SUPABASE
async function loadDreams() {
  if (!currentUser) return;

  board.innerHTML = "";

  const { data, error } = await supabase
    .from("dreams")
    .select("*")
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: false });

  if (error) {
    feedback.textContent = "Couldn't load your dreams: " + error.message;
    showEmptyBoard();
    return;
  }

  savedDreams = data || [];

  if (savedDreams.length === 0) {
    showEmptyBoard();
    return;
  }

  for (const dream of savedDreams) {
    await displayDream(dream);
  }
}

// DISPLAY A DREAM
async function displayDream(dream) {
  const card = document.createElement("article");
  card.className = "dream-card";

  if (dream.completed) {
    card.classList.add("completed");
  }

  const picture = document.createElement("img");

  picture.alt = dream.title;

  if (dream.image_path) {
    const { data, error } = await supabase.storage
      .from("dream-images")
      .createSignedUrl(dream.image_path, 3600);

    if (!error && data) {
      picture.src = data.signedUrl;
    }
  }

  const content = document.createElement("div");
  content.className = "dream-card-content";

  const categoryText = document.createElement("span");
  categoryText.className = "dream-category";
  categoryText.textContent = dream.category || "";

  const heading = document.createElement("h3");
  heading.textContent = dream.title;

  const step = document.createElement("p");
  step.textContent = "Next step: " + (dream.next_step || "");

  // EDIT DREAM
  const editButton = document.createElement("button");
  editButton.className = "dream-complete";
  editButton.textContent = "Edit dream ✎";

  editButton.addEventListener("click", async () => {
    const newTitle = prompt("Edit your dream title:", dream.title);
    if (newTitle === null || !newTitle.trim()) return;

    const newCategory = prompt(
      "Edit your category:",
      dream.category
    );
    if (newCategory === null || !newCategory.trim()) return;

    const newStep = prompt(
      "Edit your next step:",
      dream.next_step
    );
    if (newStep === null || !newStep.trim()) return;

    const { error } = await supabase
      .from("dreams")
      .update({
        title: newTitle.trim(),
        category: newCategory.trim(),
        next_step: newStep.trim()
      })
      .eq("id", dream.id)
      .eq("user_id", currentUser.id);

    if (error) {
      feedback.textContent = "Couldn't update dream: " + error.message;
      return;
    }

    feedback.textContent = "Dream updated ✨";
    await loadDreams();
  });

  // COMPLETE DREAM
  const completeButton = document.createElement("button");
  completeButton.className = "dream-complete";

  completeButton.textContent = dream.completed
    ? "Completed ✓"
    : "Mark as completed ✨";

  completeButton.addEventListener("click", async () => {
    const newStatus = !dream.completed;

    const { error } = await supabase
      .from("dreams")
      .update({ completed: newStatus })
      .eq("id", dream.id)
      .eq("user_id", currentUser.id);

    if (error) {
      feedback.textContent = "Couldn't update status: " + error.message;
      return;
    }

    await loadDreams();
  });

  // DELETE DREAM
  const deleteButton = document.createElement("button");
  deleteButton.className = "dream-complete";
  deleteButton.textContent = "Remove dream ✕";

  deleteButton.addEventListener("click", async () => {
    const confirmed = confirm("Are you sure you want to remove this dream?");

    if (!confirmed) return;

    const { error } = await supabase
      .from("dreams")
      .delete()
      .eq("id", dream.id)
      .eq("user_id", currentUser.id);

    if (error) {
      feedback.textContent = "Couldn't remove dream: " + error.message;
      return;
    }

    if (dream.image_path) {
      const { error: storageError } = await supabase.storage
        .from("dream-images")
        .remove([dream.image_path]);

      if (storageError) {
        console.error("Image cleanup failed:", storageError.message);
      }
    }

    feedback.textContent = "Dream removed.";
    await loadDreams();
  });

  content.append(
    categoryText,
    heading,
    step,
    completeButton,
    editButton,
    deleteButton
  );

  card.append(picture, content);
  board.appendChild(card);
}

// ADD A NEW DREAM
if (addDreamButton) {
  addDreamButton.addEventListener("click", async () => {
    if (!currentUser) {
      feedback.textContent = "Please log in first.";
      return;
    }

    const title = document.querySelector("#dreamTitle");
    const category = document.querySelector("#dreamCategory");
    const image = document.querySelector("#dreamImage");
    const nextStep = document.querySelector("#dreamNextStep");

    if (
      !title.value.trim() ||
      !category.value ||
      !image.files.length ||
      !nextStep.value.trim()
    ) {
      feedback.textContent =
        "Please complete all the fields first ✨";
      return;
    }

    const file = image.files[0];

    if (!file.type.startsWith("image/")) {
      feedback.textContent = "Please choose a valid image.";
      return;
    }

    feedback.textContent = "Saving your dream...";

    const imagePath =
      `${currentUser.id}/${crypto.randomUUID()}-${file.name}`;

    // UPLOAD IMAGE
    const { error: uploadError } = await supabase.storage
      .from("dream-images")
      .upload(imagePath, file);

    if (uploadError) {
      feedback.textContent =
        "Image upload failed: " + uploadError.message;
      return;
    }

    // SAVE DREAM DETAILS
    const { data, error } = await supabase
      .from("dreams")
      .insert({
        user_id: currentUser.id,
        title: title.value.trim(),
        category: category.value,
        next_step: nextStep.value.trim(),
        completed: false,
        image_path: imagePath
      })
      .select()
      .single();

    if (error) {
      await supabase.storage
        .from("dream-images")
        .remove([imagePath]);

      feedback.textContent =
        "Couldn't save your dream: " + error.message;
      return;
    }

    savedDreams.push(data);

    await loadDreams();

    title.value = "";
    category.value = "";
    image.value = "";
    nextStep.value = "";

    feedback.textContent =
      "Locked in ✨ Your dream has been saved!";
  });
}

/* DAILY INSPIRATION INTERACTIONS */

const affirmations = [
  "I am allowed to want big things.",
  "Small steps still move me forward.",
  "My pace is valid.",
  "I show up, even on quiet days.",
  "What I'm working for is worth the work.",
  "I can learn things one step at a time.",
  "My dreams deserve my effort.",
  "Progress doesn't have to be perfect."
];

const prompts = [
  "What would you try if nobody was judging?",
  "What does your ideal ordinary Tuesday look like?",
  "What will you thank yourself for a year from now?",
  "What is something new you'd love to learn?",
  "Which place would you love to explore?",
  "What kind of skills do you want to develop?",
  "What would make your everyday life more meaningful?"
];

const affirmationButton = document.querySelector("#newAffirmation");
const affirmationText = document.querySelector("#affirmationText");

const promptButton = document.querySelector("#newPrompt");
const promptText = document.querySelector("#promptText");

if (affirmationButton && affirmationText) {
  affirmationButton.addEventListener("click", () => {
    const randomIndex = Math.floor(Math.random() * affirmations.length);
    affirmationText.textContent = affirmations[randomIndex];
  });
}

if (promptButton && promptText) {
  promptButton.addEventListener("click", () => {
    const randomIndex = Math.floor(Math.random() * prompts.length);
    promptText.textContent = prompts[randomIndex];
  });
}

// =====================================
// SUPABASE AUTHENTICATION
// =====================================

const authForm = document.getElementById("authForm");
const authEmail = document.getElementById("authEmail");
const authPassword = document.getElementById("authPassword");

const loginBtn = document.getElementById("loginBtn");
const signupBtn = document.getElementById("signupBtn");
const logoutBtn = document.getElementById("logoutBtn");

const authMessage = document.getElementById("authMessage");

let currentUser = null;

// CREATE ACCOUNT
signupBtn.addEventListener("click", async () => {
    const email = authEmail.value.trim();
    const password = authPassword.value;

    if (!email || !password) {
        authMessage.textContent = "Please enter your email and password.";
        return;
    }

    const { data, error } = await supabase.auth.signUp({
        email,
        password
    });

    if (error) {
        authMessage.textContent = error.message;
        return;
    }

    authMessage.textContent =
        "Account created! Check your email if confirmation is required.";
});

// LOG IN
authForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = authEmail.value.trim();
    const password = authPassword.value;

    const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
    });

    if (error) {
        authMessage.textContent = error.message;
        return;
    }

    authMessage.textContent = "Welcome back!";
});

// LOG OUT
logoutBtn.addEventListener("click", async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
        authMessage.textContent = error.message;
    }
});

// TRACK LOGIN STATE
async function checkLogin() {
    const { data } = await supabase.auth.getSession();

    updateAuthUI(data.session?.user ?? null);
}
let lastLoadedUserId = null;

function updateAuthUI(user) {
    currentUser = user;

    if (user) {
        
        document.body.classList.remove("auth-locked");

        authMessage.textContent = `Logged in as ${user.email}`;
        logoutBtn.hidden = false;
        loginBtn.hidden = true;
        signupBtn.hidden = true;
        if (lastLoadedUserId !== user.id) {
          lastLoadedUserId = user.id;
          loadDreams();
        }

    } else {
        lastLoadedUserId = null;
        document.body.classList.add("auth-locked");

        authMessage.textContent = "Please log in to continue.";
        logoutBtn.hidden = true;
        loginBtn.hidden = false;
        signupBtn.hidden = false;
        savedDreams = [];
        board.innerHTML = "";
    }
}

supabase.auth.onAuthStateChange((_event, session) => {
    updateAuthUI(session?.user ?? null);
});

checkLogin();
// =====================================
// MAGIC SPARKLE CURSOR
// =====================================

const sparkleContainer = document.createElement("div");
sparkleContainer.id = "cursorSparkles";
document.body.appendChild(sparkleContainer);

let lastSparkleTime = 0;

document.addEventListener("pointermove", (event) => {

    if (event.pointerType === "touch") return;

    const now = Date.now();

    // Control sparkle frequency
    if (now - lastSparkleTime < 35) return;

    lastSparkleTime = now;

    // Create magical sparkles
    for (let i = 0; i < 2; i++) {

        const sparkle = document.createElement("span");

        sparkle.className = "cursor-sparkle";
        sparkle.textContent = Math.random() > 0.5 ? "✦" : "✧";

        sparkle.style.left =
            event.clientX + (Math.random() * 16 - 8) + "px";

        sparkle.style.top =
            event.clientY + (Math.random() * 16 - 8) + "px";

        sparkle.style.setProperty(
            "--move-x",
            (Math.random() * 50 - 25) + "px"
        );

        sparkle.style.setProperty(
            "--move-y",
            (Math.random() * 50 - 25) + "px"
        );

        sparkleContainer.appendChild(sparkle);

        sparkle.addEventListener("animationend", () => {
            sparkle.remove();
        });
    }
});


/* PINTEREST STYLE VISION BOARD COLLAGE */

const downloadCollageButton =
  document.querySelector("#downloadCollage");

if (downloadCollageButton) {
  downloadCollageButton.addEventListener("click", async () => {
    if (!currentUser || !savedDreams.length) {
      feedback.textContent = "Add some dreams to your board first.";
      return;
    }

    downloadCollageButton.disabled = true;
    feedback.textContent = "Creating your Pinterest-style board...";

    try {
      const dreams = savedDreams.filter(d => d.image_path);

      if (!dreams.length) {
        feedback.textContent = "Add an image to at least one dream.";
        return;
      }

      // Load private Supabase images
      async function getDreamImage(dream) {
        const { data, error } = await supabase.storage
          .from("dream-images")
          .createSignedUrl(dream.image_path, 3600);

        if (error || !data) {
          throw new Error("Unable to access a dream image.");
        }

        return new Promise((resolve, reject) => {
          const img = new Image();
          img.crossOrigin = "anonymous";
          img.onload = () => resolve(img);
          img.onerror = () => reject(
            new Error("Unable to load a dream image.")
          );
          img.src = data.signedUrl;
        });
      }

      const cards = await Promise.all(
        dreams.map(async dream => ({
          dream,
          image: await getDreamImage(dream)
        }))
      );

      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");

      const W = 1600;
      const cardW = 430;
      const gap = 42;
      const top = 330;
      const margin = 112;
      const columns = 3;

      const columnHeights = [top, top, top];
      const positions = [];

      // Pinterest masonry layout
      cards.forEach((item, index) => {
        const col = columnHeights.indexOf(
          Math.min(...columnHeights)
        );

        const imageHeights = [300, 390, 340, 420, 320];
        const imageH = imageHeights[index % imageHeights.length];
        const cardH = imageH + 155;

        const x = margin + col * (cardW + gap);
        const y = columnHeights[col];

        positions.push({
          ...item,
          x,
          y,
          imageH,
          cardH,
          rotation: index % 2 === 0 ? -0.008 : 0.008
        });

        columnHeights[col] += cardH + gap;
      });

      canvas.width = W;
      canvas.height = Math.max(...columnHeights) + 100;

      // Background
      const bg = ctx.createLinearGradient(0, 0, W, canvas.height);
      bg.addColorStop(0, "#35152f");
      bg.addColorStop(1, "#180b18");

      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, canvas.height);

      // Decorative stars
      ctx.fillStyle = "#d9b58c";

      for (let i = 0; i < 65; i++) {
        const x = (i * 173 + 71) % W;
        const y = (i * 239 + 37) % canvas.height;

        ctx.globalAlpha = 0.35;
        ctx.beginPath();
        ctx.arc(x, y, i % 3 === 0 ? 3 : 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;

      // Main heading
      ctx.textAlign = "center";
      ctx.fillStyle = "#f8e8d6";
      ctx.font = "italic 86px Georgia";
      ctx.fillText("My Vision Board", W / 2, 135);

      ctx.fillStyle = "#dba9bd";
      ctx.font = "25px Arial";
      ctx.fillText(
        "A little reminder of the life I'm creating.",
        W / 2,
        195
      );

      ctx.fillStyle = "#d9b58c";
      ctx.font = "16px Arial";
      ctx.letterSpacing = "5px";
      ctx.fillText("DREAM  •  BELIEVE  •  BECOME", W / 2, 250);
      ctx.letterSpacing = "0px";

      // Rounded image drawing
      function drawRoundedImage(img, x, y, w, h) {
        const scale = Math.max(w / img.width, h / img.height);
        const sw = w / scale;
        const sh = h / scale;

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 10);
        ctx.clip();

        ctx.drawImage(
          img,
          (img.width - sw) / 2,
          (img.height - sh) / 2,
          sw,
          sh,
          x,
          y,
          w,
          h
        );

        ctx.restore();
      }

      // Draw cards
      positions.forEach((item, index) => {
        const { dream, image, x, y, imageH, rotation } = item;

        ctx.save();

        ctx.translate(x + cardW / 2, y + item.cardH / 2);
        ctx.rotate(rotation);

        const left = -cardW / 2;
        const topY = -item.cardH / 2;

        // Paper card with shadow
        ctx.shadowColor = "rgba(0,0,0,0.35)";
        ctx.shadowBlur = 22;
        ctx.shadowOffsetY = 10;
        ctx.fillStyle = "#f7eadc";
        ctx.beginPath();
        ctx.roundRect(left, topY, cardW, item.cardH, 12);
        ctx.fill();

        ctx.shadowColor = "transparent";

        // Photo
        drawRoundedImage(
          image,
          left + 13,
          topY + 13,
          cardW - 26,
          imageH
        );

        // Category
        ctx.textAlign = "left";
        ctx.fillStyle = "#a16c7d";
        ctx.font = "bold 14px Arial";

        const category = (dream.category || "MY DREAM").toUpperCase();
        ctx.fillText(category.slice(0, 28), left + 22, topY + imageH + 43);

        // Title
        ctx.fillStyle = "#35152f";
        ctx.font = "italic 29px Georgia";

        const title = dream.title || "My Dream";
        ctx.fillText(
          title.length > 25 ? title.slice(0, 23) + "..." : title,
          left + 22,
          topY + imageH + 88
        );

        // Tiny gold accent
        ctx.fillStyle = "#bd9870";
        ctx.fillRect(
          left + 22,
          topY + imageH + 108,
          55,
          2
        );

        // Number
        ctx.textAlign = "right";
        ctx.fillStyle = "#a16c7d";
        ctx.font = "13px Arial";
        ctx.fillText(
          String(index + 1).padStart(2, "0"),
          left + cardW - 22,
          topY + item.cardH - 22
        );

        ctx.restore();
      });

      // Footer
      ctx.textAlign = "center";
      ctx.fillStyle = "#d9b58c";
      ctx.font = "italic 25px Georgia";
      ctx.fillText(
        "The life I dream of is the life I'm building so get your ass burning already! Dont wait for the right moment to come!.",
        W / 2,
        canvas.height - 35
      );

      // Download
      const link = document.createElement("a");
      link.download = "my-pinterest-vision-board.png";
      link.href = canvas.toDataURL("image/png");
      link.click();

      feedback.textContent = "Your vision board is ready! ✨";

    } catch (error) {
      console.error("Collage error:", error);
      feedback.textContent =
        "Couldn't create your collage. Please try again.";
    } finally {
      downloadCollageButton.disabled = false;
    }
  });
}

import "server-only";
import { getFileText } from "./github";

type TreeEntry = { path: string; type: string };

const NPM_KNOWN: Record<string, string> = {
  next: "Next.js",
  react: "React",
  vue: "Vue",
  nuxt: "Nuxt",
  svelte: "Svelte",
  "@sveltejs/kit": "SvelteKit",
  astro: "Astro",
  "@angular/core": "Angular",
  express: "Express",
  fastify: "Fastify",
  "@nestjs/core": "NestJS",
  vite: "Vite",
  typescript: "TypeScript",
  tailwindcss: "Tailwind CSS",
  bootstrap: "Bootstrap",
  "styled-components": "styled-components",
  "@mui/material": "Material UI",
  "framer-motion": "Framer Motion",
  motion: "Motion",
  gsap: "GSAP",
  three: "Three.js",
  "@react-three/fiber": "React Three Fiber",
  prisma: "Prisma",
  "@prisma/client": "Prisma",
  "drizzle-orm": "Drizzle",
  mongoose: "Mongoose",
  pg: "PostgreSQL",
  mysql2: "MySQL",
  "@supabase/supabase-js": "Supabase",
  firebase: "Firebase",
  stripe: "Stripe",
  "next-auth": "NextAuth",
  "@clerk/nextjs": "Clerk",
  openai: "OpenAI SDK",
  "@anthropic-ai/sdk": "Anthropic SDK",
  ai: "Vercel AI SDK",
  zod: "Zod",
  jest: "Jest",
  vitest: "Vitest",
  "@playwright/test": "Playwright",
  cypress: "Cypress",
  eslint: "ESLint",
  sass: "Sass",
  axios: "Axios",
  "socket.io": "Socket.IO",
  electron: "Electron",
  "react-native": "React Native",
  expo: "Expo",
  "@vercel/analytics": "Vercel Analytics",
  jquery: "jQuery",
};

const PY_KNOWN: Record<string, string> = {
  django: "Django",
  djangorestframework: "Django REST Framework",
  flask: "Flask",
  fastapi: "FastAPI",
  gunicorn: "Gunicorn",
  psycopg2: "PostgreSQL",
  "psycopg2-binary": "PostgreSQL",
  "dj-database-url": "dj-database-url",
  whitenoise: "WhiteNoise",
  "django-allauth": "django-allauth",
  "django-crispy-forms": "Crispy Forms",
  cloudinary: "Cloudinary",
  "dj3-cloudinary-storage": "Cloudinary",
  "django-cloudinary-storage": "Cloudinary",
  boto3: "AWS (boto3)",
  stripe: "Stripe",
  pillow: "Pillow",
  requests: "Requests",
  pandas: "pandas",
  numpy: "NumPy",
  openai: "OpenAI SDK",
  anthropic: "Anthropic SDK",
  pytest: "pytest",
  sqlalchemy: "SQLAlchemy",
  celery: "Celery",
};

const FILE_HINTS: [RegExp, string][] = [
  [/^Dockerfile$|(^|\/)docker-compose\.ya?ml$/i, "Docker"],
  [/^vercel\.json$/i, "Vercel"],
  [/^netlify\.toml$/i, "Netlify"],
  [/^Procfile$/i, "Heroku"],
  [/^\.github\/workflows\//, "GitHub Actions"],
  [/(^|\/)manage\.py$/, "Django"],
  [/(^|\/)tailwind\.config\.(js|ts|cjs|mjs)$/, "Tailwind CSS"],
  [/(^|\/)tsconfig\.json$/, "TypeScript"],
  [/\.html$/i, "HTML"],
  [/\.s?css$/i, "CSS"],
];

export type Stack = {
  frameworks: string[];
  manifests: string[];
  dependencies: { file: string; deps: string[] }[];
};

function depth(p: string) {
  return p.split("/").length - 1;
}

export async function detectStack(repo: string, tree: TreeEntry[]): Promise<Stack> {
  const found = new Set<string>();
  const manifests = tree
    .filter((t) => t.type === "blob" && depth(t.path) <= 1)
    .map((t) => t.path)
    .filter((p) => /(^|\/)(package\.json|requirements\.txt|pyproject\.toml|Pipfile|Gemfile|go\.mod|Cargo\.toml|composer\.json)$/.test(p))
    .filter((p) => !p.includes("node_modules"))
    .slice(0, 6);

  for (const t of tree) {
    for (const [re, label] of FILE_HINTS) if (re.test(t.path) && !t.path.includes("node_modules")) found.add(label);
  }

  const dependencies: Stack["dependencies"] = [];
  await Promise.all(
    manifests.map(async (file) => {
      const text = await getFileText(repo, file).catch(() => null);
      if (!text) return;
      let deps: string[] = [];
      if (file.endsWith("package.json")) {
        try {
          const pkg = JSON.parse(text);
          deps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
          found.add("Node.js");
          for (const d of deps) if (NPM_KNOWN[d]) found.add(NPM_KNOWN[d]);
        } catch {}
      } else if (file.endsWith("requirements.txt") || file.endsWith("Pipfile") || file.endsWith("pyproject.toml")) {
        found.add("Python");
        deps = text
          .split(/\r?\n/)
          .map((l) => l.trim().replace(/^["']/, ""))
          .filter((l) => l && !l.startsWith("#") && !l.startsWith("["))
          .map((l) => l.split(/[=<>~!;\[ "']/)[0].toLowerCase())
          .filter((d) => /^[a-z0-9_.-]+$/.test(d));
        for (const d of deps) if (PY_KNOWN[d]) found.add(PY_KNOWN[d]);
      } else if (file.endsWith("go.mod")) found.add("Go");
      else if (file.endsWith("Cargo.toml")) found.add("Rust");
      else if (file.endsWith("Gemfile")) found.add("Ruby");
      else if (file.endsWith("composer.json")) found.add("PHP");
      if (deps.length) dependencies.push({ file, deps: deps.slice(0, 60) });
    }),
  );

  return { frameworks: [...found].sort(), manifests, dependencies };
}

type LocalRecord = Record<string, unknown> & {
  id: string;
  createdAt: string;
  updatedAt: string;
};

type QueryParams = {
  where?: Record<string, unknown>;
  orderBy?: Record<string, "asc" | "desc">;
  limit?: number;
  offset?: number;
};

type LocalUser = {
  id: string;
  email: string;
  name: string;
  role: "admin" | "user";
};

const DB_STORAGE_KEY = "zavi.local.db.v1";
const USER_STORAGE_KEY = "zavi.local.user.v1";
export const LOCAL_AUTH_REQUEST_EVENT = "zavi:local-auth-request";

function nowIso() {
  return new Date().toISOString();
}

function defaultSeedData(): Record<string, LocalRecord[]> {
  const timestamp = nowIso();
  return {
    FaqItem: [
      {
        id: "faq-seed-1",
        question: "How does Zavi AI run on Windows 10 and Windows 11?",
        answer:
          "Zavi AI runs natively as a lightweight Windows desktop app. It launches directly from your Start Menu or Desktop shortcut with no development server required.",
        order: 1,
        createdAt: timestamp,
        updatedAt: timestamp,
      },
      {
        id: "faq-seed-2",
        question: "Does Zavi AI work offline for local settings and records?",
        answer:
          "Yes. Your local preferences, admin controls, and submitted verification records persist locally on your PC and sync automatically whenever an external backend is attached.",
        order: 2,
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    ],
    Testimonial: [
      {
        id: "testimonial-seed-1",
        userName: "Usman Tariq",
        location: "Lahore, Pakistan",
        content:
          "Faizan Service feels more like a true assistant than a command-based tool. Its ability to understand intent and execute complex tasks naturally is impressive.",
        isVerified: true,
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    ],
    PurchaseProof: [],
  };
}

function readDb(): Record<string, LocalRecord[]> {
  try {
    const raw = window.localStorage.getItem(DB_STORAGE_KEY);
    if (!raw) {
      const seeded = defaultSeedData();
      window.localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as Record<string, LocalRecord[]>;
    const seeded = defaultSeedData();
    return {
      ...seeded,
      ...parsed,
    };
  } catch {
    return defaultSeedData();
  }
}

function writeDb(db: Record<string, LocalRecord[]>) {
  try {
    window.localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota errors
  }
}

export function getLocalAuthUser(): LocalUser | null {
  try {
    const raw = window.localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    return JSON.parse(raw) as LocalUser;
  } catch {
    return null;
  }
}

export function setLocalAuthUser(user: LocalUser | null): void {
  try {
    if (!user) {
      window.localStorage.removeItem(USER_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  } catch {
    // Ignore storage errors
  }
}

function matchesWhere(
  record: LocalRecord,
  where?: Record<string, unknown>,
): boolean {
  if (!where) {
    return true;
  }

  for (const [key, condition] of Object.entries(where)) {
    if (key === "AND" && Array.isArray(condition)) {
      if (
        !condition.every((sub) =>
          matchesWhere(record, sub as Record<string, unknown>),
        )
      ) {
        return false;
      }
      continue;
    }
    if (key === "OR" && Array.isArray(condition)) {
      if (
        !condition.some((sub) =>
          matchesWhere(record, sub as Record<string, unknown>),
        )
      ) {
        return false;
      }
      continue;
    }

    const value = record[key];
    if (
      condition !== null &&
      typeof condition === "object" &&
      !Array.isArray(condition)
    ) {
      const ops = condition as Record<string, unknown>;
      if ("eq" in ops && value !== ops.eq) return false;
      if ("ne" in ops && value === ops.ne) return false;
      if ("in" in ops && Array.isArray(ops.in) && !ops.in.includes(value))
        return false;
      if ("nin" in ops && Array.isArray(ops.nin) && ops.nin.includes(value))
        return false;
      if (
        "contains" in ops &&
        !String(value ?? "")
          .toLowerCase()
          .includes(String(ops.contains ?? "").toLowerCase())
      ) {
        return false;
      }
    } else if (value !== condition) {
      return false;
    }
  }

  return true;
}

function sortRecords(
  records: LocalRecord[],
  orderBy?: Record<string, "asc" | "desc">,
): LocalRecord[] {
  if (!orderBy) {
    return records;
  }
  const entries = Object.entries(orderBy);
  if (entries.length === 0) {
    return records;
  }

  return [...records].sort((a, b) => {
    for (const [field, direction] of entries) {
      const valA = a[field];
      const valB = b[field];
      if (valA === valB) continue;
      if (valA === undefined || valA === null) return 1;
      if (valB === undefined || valB === null) return -1;
      const comparison = valA < valB ? -1 : 1;
      return direction === "desc" ? -comparison : comparison;
    }
    return 0;
  });
}

function createEntityClient(entityName: string) {
  return {
    async findMany(params?: QueryParams) {
      const db = readDb();
      const rows = db[entityName] ?? [];
      const filtered = rows.filter((row) => matchesWhere(row, params?.where));
      const sorted = sortRecords(filtered, params?.orderBy);
      const offset = params?.offset ?? 0;
      const limit = params?.limit;
      return limit !== undefined
        ? sorted.slice(offset, offset + limit)
        : sorted.slice(offset);
    },
    async findById(id: string) {
      const db = readDb();
      const rows = db[entityName] ?? [];
      return rows.find((row) => row.id === id) ?? null;
    },
    async create(data: Record<string, unknown>) {
      const db = readDb();
      const rows = db[entityName] ?? [];
      const timestamp = nowIso();
      const record: LocalRecord = {
        ...data,
        id: `${entityName.toLowerCase()}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt:
          typeof data.createdAt === "string" ? data.createdAt : timestamp,
        updatedAt: timestamp,
      };
      db[entityName] = [record, ...rows];
      writeDb(db);
      return record;
    },
    async updateById(id: string, data: Record<string, unknown>) {
      const db = readDb();
      const rows = db[entityName] ?? [];
      const index = rows.findIndex((row) => row.id === id);
      if (index === -1) {
        throw new Error(`${entityName} record "${id}" not found.`);
      }
      const updated: LocalRecord = {
        ...rows[index],
        ...data,
        id,
        updatedAt: nowIso(),
      };
      rows[index] = updated;
      db[entityName] = rows;
      writeDb(db);
      return updated;
    },
    async deleteById(id: string) {
      const db = readDb();
      const rows = db[entityName] ?? [];
      const next = rows.filter((row) => row.id !== id);
      db[entityName] = next;
      writeDb(db);
      return { id, deleted: true };
    },
  };
}

export function ensureAnimaFallback(): void {
  if (typeof window === "undefined") {
    return;
  }

  const win = window as Window & { anima?: unknown };
  if (win.anima) {
    return;
  }

  const dbProxy = new Proxy(
    {},
    {
      get(_target, prop) {
        if (typeof prop !== "string") {
          return undefined;
        }
        return createEntityClient(prop);
      },
    },
  );

  win.anima = {
    isLocalFallback: true,
    db: dbProxy,
    user: {
      async me() {
        return getLocalAuthUser();
      },
    },
    auth: {
      async login() {
        return new Promise<void>((resolve) => {
          window.dispatchEvent(
            new CustomEvent(LOCAL_AUTH_REQUEST_EVENT, {
              detail: { resolve },
            }),
          );
        });
      },
      async logout() {
        setLocalAuthUser(null);
      },
    },
  };
}

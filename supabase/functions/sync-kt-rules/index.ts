import { createClient } from "npm:@supabase/supabase-js@2";

interface SourceDocumentMeta {
  id: string;
  url: string;
  etag: string | null;
  lastModified: string | null;
  contentLength: number | null;
  status: number;
}

interface NumericStatSnapshot {
  turningPoints: number;
  startingCp: number;
  round1Cp: number;
  duelCp: {
    initiative: number;
    rival: number;
  };
  multiplayerCp: number;
  factionAdjustments?: Record<string, Record<string, number>>;
}

interface StructuralRuleEntry {
  id: string;
  title: string;
  description: string;
  factionId?: string;
}

interface RulesManifestPayload {
  edition: string;
  downloadsUrl: string;
  turningPoints: number;
  startingCp: number;
  round1Cp: number;
  duelCp: {
    initiative: number;
    rival: number;
  };
  multiplayerCp: number;
  factionAdjustments?: Record<string, Record<string, number>>;
  structuralRules?: StructuralRuleEntry[];
  documents?: SourceDocumentMeta[];
}

interface RulesVersionRow {
  id: string;
  version: string;
  source: string;
  content_hash: string;
  snapshot_payload: RulesManifestPayload;
  previous_version: string | null;
  previous_payload: RulesManifestPayload | null;
  notes: string;
  is_active: boolean;
  updated_at: string;
}

interface RequestBody {
  action?: "sync" | "revert";
  dryRun?: boolean;
  candidateManifest?: Partial<RulesManifestPayload>;
}

interface DiffSummaryResult {
  numericChanges: Array<{ path: string; before: number; after: number }>;
  structuralChanges: Array<{
    changeKind: "structural" | "new_rule" | "faction_list";
    title: string;
    sourceUrl: string;
    diffSummary: string;
    before: unknown;
    after: unknown;
  }>;
}

const WARHAMMER_DOWNLOADS_URL =
  "https://www.warhammer-community.com/en-gb/downloads/kill-team/";

const TRACKED_OFFICIAL_PDFS: ReadonlyArray<{ id: string; url: string }> = [
  {
    id: "deathwatch",
    url: "https://assets.warhammer-community.com/eng_28-01_kill_team_team_rules_deathwatch-wngg7m6abd-uc8ksrsq97.pdf",
  },
  {
    id: "kasrkin",
    url: "https://assets.warhammer-community.com/eng_29-04_kt_teamrules_kasrkin-9s2gsy4iq7-hexyjwjqrx.pdf",
  },
  {
    id: "angels-of-death",
    url: "https://assets.warhammer-community.com/eng_30-04_kill_team_team_rules_angels_of_death-xqda7gpzoe-zsibu32psi.pdf",
  },
  {
    id: "kommandos",
    url: "https://assets.warhammer-community.com/killteam_teamrules_kommandos_eng_20-awas21vtss.pdf",
  },
  {
    id: "phobos-strike-team",
    url: "https://assets.warhammer-community.com/eng_jul25_kt_teamrules_phobos_strike_team-b6ucsxeqii-zz4xcyoa3s.pdf",
  },
  {
    id: "legionaries",
    url: "https://assets.warhammer-community.com/eng_29-10_kill_team_team_rules_legionaries-e5hsbsasn6-l5akyfyeyu.pdf",
  },
  {
    id: "plague-marines",
    url: "https://assets.warhammer-community.com/eng_plague_marines_online_rules-wqjvit50wj-jvekzllwdl.pdf",
  },
  {
    id: "warpcoven",
    url: "https://assets.warhammer-community.com/eng_17-12_killteam_warpcoven_online_rules-7t5erqvwrq-qvwkadlm73.pdf",
  },
  {
    id: "pathfinders",
    url: "https://assets.warhammer-community.com/eng_kt_pathfinders_mar25-auufitmbyz-v94ggv74r9.pdf",
  },
  {
    id: "hierotek-circle",
    url: "https://assets.warhammer-community.com/eng_29-04_kt_teamrules_hierotek_circle-o4ojjsfngr-t8uuy32lcb.pdf",
  },
];

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-cron-secret",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
    },
  });
}

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item)).join(",")}]`;
  }
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record).sort();
  return `{${keys
    .map((key) => `${JSON.stringify(key)}:${stableStringify(record[key])}`)
    .join(",")}}`;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 7000,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function inspectOfficialSources(): Promise<{
  discoveredPdfUrls: string[];
  documents: SourceDocumentMeta[];
}> {
  const discoveredSet = new Set<string>();

  try {
    const pageRes = await fetchWithTimeout(
      WARHAMMER_DOWNLOADS_URL,
      {
        method: "GET",
        headers: {
          "User-Agent": "KillTeamCompanionSync/1.0 (+https://warhammer-community.com)",
          Accept: "text/html,application/json",
        },
      },
      8000,
    );
    if (pageRes.ok) {
      const html = await pageRes.text();
      const pdfMatches = html.match(
        /https:\/\/assets\.warhammer-community\.com\/[A-Za-z0-9._/-]+\.pdf/g,
      );
      if (pdfMatches) {
        for (const match of pdfMatches) {
          if (
            match.toLowerCase().includes("kill") ||
            match.toLowerCase().includes("kt")
          ) {
            discoveredSet.add(match);
          }
        }
      }
    }
  } catch {
    // External site may block or timeout; continue with tracked PDF headers.
  }

  const documents: SourceDocumentMeta[] = await Promise.all(
    TRACKED_OFFICIAL_PDFS.map(async (entry) => {
      try {
        const headRes = await fetchWithTimeout(
          entry.url,
          { method: "HEAD" },
          6000,
        );
        const contentLengthRaw = headRes.headers.get("content-length");
        const contentLength = contentLengthRaw
          ? Number.parseInt(contentLengthRaw, 10)
          : null;
        return {
          id: entry.id,
          url: entry.url,
          etag: headRes.headers.get("etag"),
          lastModified: headRes.headers.get("last-modified"),
          contentLength:
            contentLength !== null && !Number.isNaN(contentLength)
              ? contentLength
              : null,
          status: headRes.status,
        };
      } catch {
        return {
          id: entry.id,
          url: entry.url,
          etag: null,
          lastModified: null,
          contentLength: null,
          status: 0,
        };
      }
    }),
  );

  return {
    discoveredPdfUrls: Array.from(discoveredSet).sort(),
    documents,
  };
}

function collectNumericChanges(
  before: NumericStatSnapshot,
  after: NumericStatSnapshot,
): Array<{ path: string; before: number; after: number }> {
  const changes: Array<{ path: string; before: number; after: number }> = [];
  const checkScalar = (path: string, prevVal: number, nextVal: number) => {
    if (prevVal !== nextVal && Number.isFinite(nextVal)) {
      changes.push({ path, before: prevVal, after: nextVal });
    }
  };

  checkScalar("turningPoints", before.turningPoints, after.turningPoints);
  checkScalar("startingCp", before.startingCp, after.startingCp);
  checkScalar("round1Cp", before.round1Cp, after.round1Cp);
  checkScalar("duelCp.initiative", before.duelCp.initiative, after.duelCp.initiative);
  checkScalar("duelCp.rival", before.duelCp.rival, after.duelCp.rival);
  checkScalar("multiplayerCp", before.multiplayerCp, after.multiplayerCp);

  const prevAdj = before.factionAdjustments ?? {};
  const nextAdj = after.factionAdjustments ?? {};
  for (const factionId of new Set([
    ...Object.keys(prevAdj),
    ...Object.keys(nextAdj),
  ])) {
    const prevStats = prevAdj[factionId] ?? {};
    const nextStats = nextAdj[factionId] ?? {};
    for (const statKey of Object.keys(nextStats)) {
      const prevVal = prevStats[statKey];
      const nextVal = nextStats[statKey];
      if (
        typeof prevVal === "number" &&
        typeof nextVal === "number" &&
        prevVal !== nextVal
      ) {
        changes.push({
          path: `factionAdjustments.${factionId}.${statKey}`,
          before: prevVal,
          after: nextVal,
        });
      }
    }
  }

  return changes;
}

function classifyRuleChanges(
  current: RulesManifestPayload,
  candidate: RulesManifestPayload,
): DiffSummaryResult {
  const numericChanges = collectNumericChanges(current, candidate);
  const structuralChanges: DiffSummaryResult["structuralChanges"] = [];

  if (current.edition !== candidate.edition) {
    structuralChanges.push({
      changeKind: "structural",
      title: `Cambio de edicion: ${candidate.edition}`,
      sourceUrl: candidate.downloadsUrl,
      diffSummary: `Edicion cambio de "${current.edition}" a "${candidate.edition}".`,
      before: current.edition,
      after: candidate.edition,
    });
  }

  const prevDocs = new Map(
    (current.documents ?? []).map((doc) => [doc.id, doc]),
  );
  for (const nextDoc of candidate.documents ?? []) {
    if (nextDoc.status === 0) continue;
    const prevDoc = prevDocs.get(nextDoc.id);
    if (!prevDoc) {
      if ((current.documents ?? []).length > 0) {
        structuralChanges.push({
          changeKind: "faction_list",
          title: `Nuevo PDF oficial detectado: ${nextDoc.id}`,
          sourceUrl: nextDoc.url,
          diffSummary: `Se detecto un nuevo documento oficial para ${nextDoc.id}.`,
          before: null,
          after: nextDoc,
        });
      }
      continue;
    }

    const etagChanged =
      nextDoc.etag !== null &&
      prevDoc.etag !== null &&
      nextDoc.etag !== prevDoc.etag;
    const lengthChanged =
      nextDoc.contentLength !== null &&
      prevDoc.contentLength !== null &&
      nextDoc.contentLength !== prevDoc.contentLength;

    if (etagChanged || lengthChanged) {
      structuralChanges.push({
        changeKind: "structural",
        title: `PDF oficial actualizado: ${nextDoc.id}`,
        sourceUrl: nextDoc.url,
        diffSummary: `Cambio de metadata en ${nextDoc.id} (ETag: ${prevDoc.etag ?? "-"} -> ${nextDoc.etag ?? "-"}, tamano: ${prevDoc.contentLength ?? 0} -> ${nextDoc.contentLength ?? 0}).`,
        before: prevDoc,
        after: nextDoc,
      });
    }
  }

  const prevRules = new Map(
    (current.structuralRules ?? []).map((rule) => [rule.id, rule]),
  );
  for (const nextRule of candidate.structuralRules ?? []) {
    const prevRule = prevRules.get(nextRule.id);
    if (!prevRule) {
      structuralChanges.push({
        changeKind: "new_rule",
        title: `Regla nueva: ${nextRule.title}`,
        sourceUrl: candidate.downloadsUrl,
        diffSummary: nextRule.description,
        before: null,
        after: nextRule,
      });
    } else if (
      prevRule.description !== nextRule.description ||
      prevRule.title !== nextRule.title
    ) {
      structuralChanges.push({
        changeKind: "structural",
        title: `Regla modificada: ${nextRule.title}`,
        sourceUrl: candidate.downloadsUrl,
        diffSummary: `Texto de regla actualizado para "${nextRule.title}".`,
        before: prevRule,
        after: nextRule,
      });
    }
  }

  return { numericChanges, structuralChanges };
}

function buildVersionTag(date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  const hh = String(date.getUTCHours()).padStart(2, "0");
  const mm = String(date.getUTCMinutes()).padStart(2, "0");
  return `KT24-${y}.${m}.${d}-${hh}${mm}`;
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }

  const cronSecret = Deno.env.get("CRON_SECRET");
  if (cronSecret) {
    const headerSecret = req.headers.get("x-cron-secret");
    if (headerSecret !== cronSecret) {
      return jsonResponse({ error: "Unauthorized" }, 401);
    }
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse(
      { error: "Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY" },
      500,
    );
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });

  let body: RequestBody = {};
  if (req.method === "POST") {
    try {
      const text = await req.text();
      if (text.trim()) {
        body = JSON.parse(text) as RequestBody;
      }
    } catch {
      return jsonResponse({ error: "Invalid JSON body" }, 400);
    }
  }

  const reqUrl = new URL(req.url);
  const action =
    body.action ??
    (reqUrl.searchParams.get("action") === "revert" ? "revert" : "sync");

  const { data: activeRow, error: activeError } = await supabase
    .from("rules_versions")
    .select("*")
    .eq("is_active", true)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle<RulesVersionRow>();

  if (activeError || !activeRow) {
    return jsonResponse(
      { error: activeError?.message ?? "Active rules_versions row not found" },
      500,
    );
  }

  if (action === "revert") {
    if (!activeRow.previous_version) {
      return jsonResponse(
        { error: "No hay version anterior respaldada para revertir." },
        409,
      );
    }

    await supabase
      .from("rules_versions")
      .update({ is_active: false })
      .eq("id", activeRow.id);

    const { error: restoreError } = await supabase
      .from("rules_versions")
      .update({
        is_active: true,
        notes: `Revertido manualmente desde ${activeRow.version}.`,
      })
      .eq("version", activeRow.previous_version);

    if (restoreError) {
      return jsonResponse({ error: restoreError.message }, 500);
    }

    return jsonResponse({
      status: "reverted",
      restoredVersion: activeRow.previous_version,
      revertedFrom: activeRow.version,
    });
  }

  const crawled = body.candidateManifest
    ? null
    : await inspectOfficialSources();

  const candidateManifest: RulesManifestPayload = {
    ...activeRow.snapshot_payload,
    ...body.candidateManifest,
    documents:
      body.candidateManifest?.documents ??
      crawled?.documents.filter((d) => d.status > 0) ??
      activeRow.snapshot_payload.documents,
  };

  const nextHash = await sha256Hex(stableStringify(candidateManifest));
  if (nextHash === activeRow.content_hash && !body.candidateManifest) {
    return jsonResponse({
      status: "up_to_date",
      version: activeRow.version,
      hash: nextHash,
      discoveredPdfCount: crawled?.discoveredPdfUrls.length ?? 0,
    });
  }

  const diff = classifyRuleChanges(activeRow.snapshot_payload, candidateManifest);

  if (
    diff.numericChanges.length === 0 &&
    diff.structuralChanges.length === 0
  ) {
    if (!body.dryRun && activeRow.content_hash !== nextHash) {
      await supabase
        .from("rules_versions")
        .update({
          content_hash: nextHash,
          snapshot_payload: candidateManifest,
        })
        .eq("id", activeRow.id);
    }

    return jsonResponse({
      status: "up_to_date",
      version: activeRow.version,
      hash: nextHash,
    });
  }

  const targetVersion = buildVersionTag();
  let appliedNumericVersion: string | null = null;

  if (diff.numericChanges.length > 0 && !body.dryRun) {
    const numericPayload: RulesManifestPayload = {
      ...activeRow.snapshot_payload,
      turningPoints: candidateManifest.turningPoints,
      startingCp: candidateManifest.startingCp,
      round1Cp: candidateManifest.round1Cp,
      duelCp: candidateManifest.duelCp,
      multiplayerCp: candidateManifest.multiplayerCp,
      factionAdjustments: candidateManifest.factionAdjustments,
      documents: candidateManifest.documents,
    };
    const numericHash = await sha256Hex(stableStringify(numericPayload));

    await supabase
      .from("rules_versions")
      .update({ is_active: false })
      .eq("id", activeRow.id);

    const summaryNotes = diff.numericChanges
      .map((c) => `${c.path}: ${c.before} -> ${c.after}`)
      .join("; ");

    const { error: insertVersionError } = await supabase
      .from("rules_versions")
      .insert({
        version: targetVersion,
        source: "Warhammer Community",
        content_hash: numericHash,
        snapshot_payload: numericPayload,
        previous_version: activeRow.version,
        previous_payload: activeRow.snapshot_payload,
        notes: `Actualizacion numerica automatica: ${summaryNotes}`,
        is_active: true,
      });

    if (insertVersionError) {
      await supabase
        .from("rules_versions")
        .update({ is_active: true })
        .eq("id", activeRow.id);
      return jsonResponse({ error: insertVersionError.message }, 500);
    }

    appliedNumericVersion = targetVersion;
  }

  let queuedCount = 0;
  if (diff.structuralChanges.length > 0 && !body.dryRun) {
    const queueRows = diff.structuralChanges.map((item) => ({
      target_version: targetVersion,
      base_version: appliedNumericVersion ?? activeRow.version,
      source_url: item.sourceUrl,
      change_kind: item.changeKind,
      title: item.title,
      diff_summary: item.diffSummary,
      diff_payload: {
        hash: nextHash,
        before: item.before,
        after: candidateManifest,
      },
      status: "pending",
    }));

    const { error: queueError } = await supabase
      .from("rules_review_queue")
      .insert(queueRows);

    if (queueError) {
      return jsonResponse({ error: queueError.message }, 500);
    }
    queuedCount = queueRows.length;
  }

  return jsonResponse({
    status: body.dryRun ? "dry_run" : "processed",
    baseVersion: activeRow.version,
    targetVersion,
    appliedNumericVersion,
    numericChangesCount: diff.numericChanges.length,
    queuedStructuralCount: queuedCount,
    numericChanges: diff.numericChanges,
    structuralChanges: diff.structuralChanges,
  });
});

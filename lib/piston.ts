export type PistonResult = {
    run?: { stdout: string; stderr: string; output: string; code: number | null; signal: string | null };
    compile?: { output: string; code: number | null };
    language: string;
    version: string;
};

export function validCases(value: unknown): value is { input: string; output: string }[] {
    return Array.isArray(value) && value.length > 0 && value.every(item =>
        typeof item?.input === "string" && typeof item?.output === "string");
}

export function failure(result: PistonResult) {
    if (result.compile && result.compile.code !== 0) {
        return { verdict: "COMPILATION_ERROR", reason: result.compile.output || "Compilation failed" };
    }
    if (!result.run || typeof result.run.stdout !== "string") {
        return { verdict: "JUDGE_ERROR", reason: "Execution service returned no result" };
    }
    if (result.run.signal || result.run.code !== 0) {
        return { verdict: "RUNTIME_ERROR", reason: result.run.stderr || result.run.signal || "Program failed" };
    }
    return null;
}

export async function executeCode(language: string, source: string, inputs: string[]): Promise<PistonResult[]> {
    const api = process.env.PISTON_API_URL || "https://emkc.org/api/v2/piston";
    const aliases: Record<string, string> = { cpp: "c++", js: "javascript" };
    const id = language.toLowerCase();
    const results: PistonResult[] = [];
    for (const input of inputs) {
        if (results.length) await new Promise(resolve => setTimeout(resolve, 500));
        const res = await fetch(api.replace(/\/+$/, "") + "/execute", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                language: aliases[id] ?? id, version: "*", files: [{ content: source }],
                stdin: input, args: [], compile_timeout: 10000, run_timeout: 3000,
            }),
            signal: AbortSignal.timeout(20000),
        });
        if (!res.ok) throw new Error(`Execution service unavailable (HTTP ${res.status})`);
        const result: PistonResult = await res.json();
        if (!result || (!result.compile && !result.run)) throw new Error("Invalid execution service response");
        results.push(result);
    }
    return results;
}

export async function runQueuedProgram(language: string, code: string, input: string) {
    // Queued jobs must use an explicitly configured sandbox.
    if (!process.env.PISTON_API_URL) throw new Error("Worker requires PISTON_API_URL");
    const [result] = await executeCode(language, code, [input]);
    const error = failure(result);
    if (error) throw new Error(error.reason);
    return result.run!.stdout;
}

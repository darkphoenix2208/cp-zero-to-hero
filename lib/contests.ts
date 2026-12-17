
export interface Contest {
    name: string;
    url: string;
    start_time: string;
    end_time: string;
    duration: string; // seconds as string
    site: string;
    in_24_hours: string;
    status: string;
}

const day = 86_400_000;

function startsWithinDay(start: number, now = Date.now()) {
    return start > now && start - now <= day ? "Yes" : "No";
}


// Helper: Get date 30 days ago
const getHistoryLimit = () => new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

async function fetchCodeforces(): Promise<Contest[]> {
    try {
        const cfRes = await fetch('https://codeforces.com/api/contest.list?gym=false', { signal: AbortSignal.timeout(5000), next: { revalidate: 3600 } });
        const cfData = await cfRes.json();

        if (cfData.status === 'OK') {
            const limit = getHistoryLimit().getTime() / 1000;
            return cfData.result
                .filter((c: any) => c.startTimeSeconds > limit) // Last 30 days + Future
                .map((c: any) => ({
                    name: c.name,
                    url: "https://codeforces.com/contests/" + c.id,
                    start_time: new Date(c.startTimeSeconds * 1000).toISOString(),
                    end_time: new Date((c.startTimeSeconds + c.durationSeconds) * 1000).toISOString(),
                    duration: c.durationSeconds.toString(),
                    site: "Codeforces",
                    in_24_hours: startsWithinDay(c.startTimeSeconds * 1000),
                    status: c.phase // BEFORE or FINISHED
                }));
        }
    } catch (e) {
        console.warn("CF Direct Fetch Failed", e);
    }
    return [];
}

async function fetchLeetCode(): Promise<Contest[]> {
    const staticLC: Contest[] = [];

    // 1. Try Real API for Upcoming
    try {
        const query = `
        {
            contestUpcomingContests {
                title
                titleSlug
                startTime
                duration
            }
        }`;

        const res = await fetch('https://leetcode.com/graphql', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
            body: JSON.stringify({ query }),
            signal: AbortSignal.timeout(5000), next: { revalidate: 3600 }
        });

        const data = await res.json();
        if (data.data && data.data.contestUpcomingContests) {
            const realUpcoming = data.data.contestUpcomingContests.map((c: any) => ({
                name: c.title,
                url: `https://leetcode.com/contest/${c.titleSlug}`,
                start_time: new Date(c.startTime * 1000).toISOString(),
                end_time: new Date((c.startTime + c.duration) * 1000).toISOString(),
                duration: c.duration.toString(),
                site: "LeetCode",
                in_24_hours: startsWithinDay(c.startTime * 1000),
                status: c.startTime * 1000 > Date.now() ? "BEFORE" : (c.startTime + c.duration) * 1000 > Date.now() ? "CODING" : "FINISHED"
            }));
            staticLC.push(...realUpcoming);
        }
    } catch (e) {
        console.warn("LC Direct Fetch Failed", e);
    }

    // Only estimate future dates when the provider has no upcoming rounds.
    const now = Date.now();
    const estimates = weeklySchedule("LeetCode", "Weekly Contest", "https://leetcode.com/contest/",
        0, 2, 30, 5400, now);
    const hasUpcoming = staticLC.some(c => Date.parse(c.start_time) > now);
    const confirmed = new Set(staticLC.map(c => c.start_time));
    return [...staticLC, ...estimates.filter(c =>
        !confirmed.has(c.start_time) && (!hasUpcoming || c.status !== "BEFORE"))];
}

function weeklySchedule(site: string, name: string, url: string, weekday: number,
                        hour: number, minute: number, seconds: number, now: number): Contest[] {
    // Anchor in UTC so the result is independent of server time zone and DST.
    const next = new Date(now);
    next.setUTCDate(next.getUTCDate() + (weekday - next.getUTCDay() + 7) % 7);
    next.setUTCHours(hour, minute, 0, 0);
    if (next.getTime() <= now) next.setUTCDate(next.getUTCDate() + 7);

    return Array.from({ length: 8 }, (_, i) => {
        const start = next.getTime() + (i - 4) * 7 * day;
        const end = start + seconds * 1000;
        return {
            name: name + " (Est.)", url, site,
            start_time: new Date(start).toISOString(),
            end_time: new Date(end).toISOString(),
            duration: String(seconds),
            in_24_hours: startsWithinDay(start, now),
            status: start > now ? "BEFORE" : end > now ? "CODING" : "FINISHED",
        };
    });
}

export async function getUpcomingContests() {
    const [cf, lc] = await Promise.all([fetchCodeforces(), fetchLeetCode()]);
    const now = Date.now();
    const ac = weeklySchedule("AtCoder", "AtCoder Beginner Contest", "https://atcoder.jp/", 6, 12, 0, 6000, now);
    const cc = weeklySchedule("CodeChef", "CodeChef Starters", "https://www.codechef.com/", 3, 14, 30, 7200, now);
    return [...cf, ...lc, ...ac, ...cc].sort((a, b) => Date.parse(a.start_time) - Date.parse(b.start_time));
}

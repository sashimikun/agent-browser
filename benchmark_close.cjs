const { chromium } = require('playwright');
const { performance } = require('perf_hooks');

async function runBenchmark(parallel) {
    const browser = await chromium.launch();
    const context = await browser.newContext();

    // Create 50 pages
    const pages = [];
    for (let i = 0; i < 50; i++) {
        pages.push(await context.newPage());
    }

    const start = performance.now();

    if (parallel) {
        await Promise.all(pages.map(p => p.close().catch(() => {})));
    } else {
        for (const page of pages) {
            await page.close().catch(() => {});
        }
    }

    const end = performance.now();
    await browser.close();

    return end - start;
}

async function main() {
    console.log("Warming up...");
    await runBenchmark(false);

    console.log("Running benchmarks...");
    let seqTime = 0;
    let parTime = 0;

    const runs = 5;
    for (let i = 0; i < runs; i++) {
        seqTime += await runBenchmark(false);
        parTime += await runBenchmark(true);
    }

    console.log(`Sequential average: ${(seqTime/runs).toFixed(2)} ms`);
    console.log(`Parallel average: ${(parTime/runs).toFixed(2)} ms`);
}

main().catch(console.error);

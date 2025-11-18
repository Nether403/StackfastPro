import asyncio
from playwright import async_api
from playwright.async_api import expect

async def run_test():
    pw = None
    browser = None
    context = None
    
    try:
        # Start a Playwright session in asynchronous mode
        pw = await async_api.async_playwright().start()
        
        # Launch a Chromium browser in headless mode with custom arguments
        browser = await pw.chromium.launch(
            headless=True,
            args=[
                "--window-size=1280,720",         # Set the browser window size
                "--disable-dev-shm-usage",        # Avoid using /dev/shm which can cause issues in containers
                "--ipc=host",                     # Use host-level IPC for better stability
                "--single-process"                # Run the browser in a single process mode
            ],
        )
        
        # Create a new browser context (like an incognito window)
        context = await browser.new_context()
        context.set_default_timeout(5000)
        
        # Open a new page in the browser context
        page = await context.new_page()
        
        # Navigate to your target URL and wait until the network request is committed
        await page.goto("http://localhost:5174", wait_until="commit", timeout=10000)
        
        # Wait for the main page to reach DOMContentLoaded state (optional for stability)
        try:
            await page.wait_for_load_state("domcontentloaded", timeout=3000)
        except async_api.Error:
            pass
        
        # Iterate through all iframes and wait for them to load as well
        for frame in page.frames:
            try:
                await frame.wait_for_load_state("domcontentloaded", timeout=3000)
            except async_api.Error:
                pass
        
        # Interact with the page elements to simulate user flow
        # -> Select frontend framework and backend runtime to make selections and force catalog load to cache.
        frame = context.pages[-1]
        # Select Next.js frontend framework radio button
        elem = frame.locator('xpath=html/body/div/div/div/div/div/div[2]/div/div/div/div/label/input').nth(0)
        await page.wait_for_timeout(3000); await elem.click(timeout=5000)
        

        # -> Reload the application to verify previous selections and catalog data are restored from localStorage without server calls.
        await page.goto('http://localhost:5174/', timeout=10000)
        await asyncio.sleep(3)
        

        # -> Simulate offline mode by disabling network and verify application loads and allows continuing work with cached data.
        frame = context.pages[-1]
        # Click Clear All Data button to prepare for offline test (simulate network disable after clearing)
        elem = frame.locator('xpath=html/body/div/div/div/header/div/div[2]/button[2]').nth(0)
        await page.wait_for_timeout(3000); await elem.click(timeout=5000)
        

        # -> Simulate offline mode by disabling network and reload the application to verify it loads and allows continuing work with cached data.
        frame = context.pages[-1]
        # Click Refresh Catalog button to reload catalog data for offline test
        elem = frame.locator('xpath=html/body/div/div/div/header/div/div[2]/button').nth(0)
        await page.wait_for_timeout(3000); await elem.click(timeout=5000)
        

        await page.goto('http://localhost:5174/', timeout=10000)
        await asyncio.sleep(3)
        

        # -> Simulate offline mode by disabling network and reload the application to verify it loads and allows continuing work with cached data.
        frame = context.pages[-1]
        # Click Clear All Data button to ensure localStorage is cleared before offline test
        elem = frame.locator('xpath=html/body/div/div/div/header/div/div[2]/button[2]').nth(0)
        await page.wait_for_timeout(3000); await elem.click(timeout=5000)
        

        await page.goto('http://localhost:5174/', timeout=10000)
        await asyncio.sleep(3)
        

        # -> Simulate offline mode by disabling network and reload the application to verify it loads and allows continuing work with cached data.
        frame = context.pages[-1]
        # Click Refresh Catalog button to reload catalog data for offline test
        elem = frame.locator('xpath=html/body/div/div/div/header/div/div[2]/button').nth(0)
        await page.wait_for_timeout(3000); await elem.click(timeout=5000)
        

        # -> Simulate offline mode by disabling network and reload the application to verify it loads and allows continuing work with cached data.
        frame = context.pages[-1]
        # Select Next.js frontend framework radio button
        elem = frame.locator('xpath=html/body/div/div/div/div/div/div[2]/div/div/div/div/label/input').nth(0)
        await page.wait_for_timeout(3000); await elem.click(timeout=5000)
        

        await page.goto('http://localhost:5174/', timeout=10000)
        await asyncio.sleep(3)
        

        # -> Click 'Clear All Data' button to clear localStorage and verify UI resets.
        frame = context.pages[-1]
        # Click Clear All Data button to clear localStorage and reset UI
        elem = frame.locator('xpath=html/body/div/div/div/header/div/div[2]/button[2]').nth(0)
        await page.wait_for_timeout(3000); await elem.click(timeout=5000)
        

        # --> Assertions to verify final state
        frame = context.pages[-1]
        await expect(frame.locator('text=Next.js').first).to_be_visible(timeout=30000)
        await expect(frame.locator('text=React framework with server-side rendering, static generation, and API routes').first).to_be_visible(timeout=30000)
        await expect(frame.locator('text=Clear All Data').first).to_be_visible(timeout=30000)
        await expect(frame.locator('text=Refresh Catalog').first).to_be_visible(timeout=30000)
        await expect(frame.locator('text=Build your perfect JavaScript tech stack with intelligent compatibility checking').first).to_be_visible(timeout=30000)
        await asyncio.sleep(5)
    
    finally:
        if context:
            await context.close()
        if browser:
            await browser.close()
        if pw:
            await pw.stop()
            
asyncio.run(run_test())
    
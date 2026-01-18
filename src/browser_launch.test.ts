import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { BrowserManager } from './browser.js';
import { chromium } from 'playwright-core';

// Mock playwright
vi.mock('playwright-core', async () => {
  const actual = await vi.importActual('playwright-core');
  return {
    ...actual,
    chromium: {
      ...actual.chromium,
      launch: vi.fn().mockResolvedValue({
        newContext: vi.fn().mockResolvedValue({
          pages: () => [],
          newPage: vi.fn().mockResolvedValue({
            on: vi.fn(),
          }),
          setDefaultTimeout: vi.fn(),
        }),
        close: vi.fn().mockResolvedValue(undefined),
      }),
      connectOverCDP: vi.fn(),
    },
  };
});

describe('BrowserManager Launch', () => {
  let browser: BrowserManager;

  beforeEach(() => {
    browser = new BrowserManager();
    vi.clearAllMocks();
  });

  afterEach(async () => {
    await browser.close();
  });

  it('should launch with remote-debugging-port when cdpPort is provided and headless is false', async () => {
    const cdpPort = 9222;
    await browser.launch({
      id: '1',
      action: 'launch',
      cdpPort,
      headless: false,
    });

    expect(chromium.launch).toHaveBeenCalledWith(
      expect.objectContaining({
        args: expect.arrayContaining([`--remote-debugging-port=${cdpPort}`]),
        headless: false,
      })
    );

    // verify connectOverCDP was NOT called
    expect(chromium.connectOverCDP).not.toHaveBeenCalled();
  });

  it('should connect via CDP when cdpPort is provided and headless is true (default)', async () => {
    const cdpPort = 9222;

    // Mock connectOverCDP success
    const mockContext = {
      pages: () => [{ url: () => 'http://example.com', on: vi.fn() }],
      on: vi.fn(),
    };
    const mockBrowser = {
      contexts: () => [mockContext],
      close: vi.fn().mockResolvedValue(undefined),
      isConnected: () => true,
    };
    vi.mocked(chromium.connectOverCDP).mockResolvedValue(mockBrowser as any);

    await browser.launch({
      id: '1',
      action: 'launch',
      cdpPort,
      // headless defaults to true
    });

    expect(chromium.connectOverCDP).toHaveBeenCalledWith(
      expect.stringContaining(cdpPort.toString())
    );
    expect(chromium.launch).not.toHaveBeenCalled();
  });

  it('should connect via CDP when cdpPort is provided and headless is undefined', async () => {
    const cdpPort = 9222;

    // Mock connectOverCDP success
    const mockContext = {
      pages: () => [{ url: () => 'http://example.com', on: vi.fn() }],
      on: vi.fn(),
    };
    const mockBrowser = {
      contexts: () => [mockContext],
      close: vi.fn().mockResolvedValue(undefined),
      isConnected: () => true,
    };
    vi.mocked(chromium.connectOverCDP).mockResolvedValue(mockBrowser as any);

    await browser.launch({
      id: '1',
      action: 'launch',
      cdpPort,
    });

    expect(chromium.connectOverCDP).toHaveBeenCalled();
    expect(chromium.launch).not.toHaveBeenCalled();
  });
});

// ==UserScript==
// @name         GitHub AI 代码分析助手
// @namespace    http://tampermonkey.net/
// @version      3.3.0
// @description  为 GitHub 仓库添加 AI 代码分析入口
// @match        https://github.com/*/*
// @run-at       document-idle
// @noframes
// @grant        none
// @license      MIT
// @downloadURL  https://update.greasyfork.org/scripts/545686/GitHub%20AI%20%E4%BB%A3%E7%A0%81%E5%88%86%E6%9E%90%E5%8A%A9%E6%89%8B.user.js
// @updateURL    https://update.greasyfork.org/scripts/545686/GitHub%20AI%20%E4%BB%A3%E7%A0%81%E5%88%86%E6%9E%90%E5%8A%A9%E6%89%8B.meta.js
// ==/UserScript==

(function () {
    'use strict';

    const DEBUG_PREFIX = '[GitHub AI Code Analysis]';
    console.info(`${DEBUG_PREFIX} loaded`, window.location.href);

    const ROOT_ID = 'github-ai-code-analysis';
    const MENU_ID = `${ROOT_ID}-menu`;
    const RESERVED_ROUTES = new Set([
        'about', 'account', 'actions', 'collections', 'compare', 'contact', 'customer-stories',
        'discussions', 'issues',
        'enterprise', 'events', 'explore', 'features', 'login', 'marketplace',
        'new', 'notifications', 'orgs', 'organizations', 'pricing', 'security',
        'settings', 'site', 'sponsors', 'team', 'topics', 'trending', 'users', 'pulls', 'wiki'
    ]);

    const services = [
        {
            name: 'zread.ai',
            description: 'AI repository analysis',
            buildUrl: (owner, repo) => `https://zread.ai/${owner}/${repo}`
        },
        {
            name: 'deepwiki.com',
            description: 'AI-generated repository wiki',
            buildUrl: (owner, repo) => `https://deepwiki.com/${owner}/${repo}`
        },
        {
            name: 'gitingest.com',
            description: 'Repository digest',
            buildUrl: (owner, repo) => `https://gitingest.com/${owner}/${repo}`
        },
        {
            name: 'context7.com',
            description: 'Repository context for AI',
            buildUrl: (owner, repo) => `https://context7.com/${owner.toLowerCase()}/${repo.toLowerCase()}`
        },
        {
            name: 'gitpodcast.com',
            description: 'Convert repository to podcast',
            buildUrl: (owner, repo) => `https://www.gitpodcast.com/${owner}/${repo}`
        },
        {
            name: 'gitdiagram.com',
            description: 'Visualize repository architecture',
            buildUrl: (owner, repo) => `https://gitdiagram.com/${owner}/${repo}`
        },
        {
            name: 'gitmcp.io',
            description: 'Repository MCP integration',
            buildUrl: (owner, repo) => `https://gitmcp.io/${owner}/${repo}`
        },
        {
            name: 'repomix.com',
            description: 'Pack repository into one file',
            buildUrl: (owner, repo) => `https://repomix.com/?repo=${encodeURIComponent(`https://github.com/${owner}/${repo}`)}`
        }
    ];

    function getRepository() {
        const parts = window.location.pathname.split('/').filter(Boolean);
        const owner = parts[0];
        const repo = parts[1];
        const section = parts[2];

        if (!owner || !repo || RESERVED_ROUTES.has(owner.toLowerCase())) {
            return null;
        }

        // 只在仓库主页、目录页和文件页显示，避免出现在 Issues、Pull requests 等页面。
        if (section && section !== 'tree' && section !== 'blob') {
            return null;
        }

        return {
            owner: decodeURIComponent(owner),
            repo: decodeURIComponent(repo)
        };
    }

    function getActionsContainer() {
        const selectors = [
            'ul.pagehead-actions',
            '[data-component="PH_Actions"]',
            '[data-testid="repository-actions"]',
            '.js-header-actions'
        ];

        for (const selector of selectors) {
            const element = document.querySelector(selector);
            if (element) {
                return element;
            }
        }

        return null;
    }

    function getStarAnchor() {
        const selectors = [
            '#repo-stars-counter-star',
            '[data-testid="star-button"]',
            'form[action*="/star"]',
            '[data-hydro-click*="star button"]',
            'button[aria-label*="star" i]',
            'a[aria-label*="star" i]'
        ];

        for (const selector of selectors) {
            const target = document.querySelector(selector);
            if (!target) {
                continue;
            }

            const listItem = target.closest('li');
            if (listItem) {
                return listItem;
            }

            return target.closest('[role="group"], .BtnGroup, [data-component="ButtonGroup"]') || target;
        }

        return null;
    }

    function addStyles() {
        if (document.getElementById(`${ROOT_ID}-style`)) {
            return;
        }

        const style = document.createElement('style');
        style.id = `${ROOT_ID}-style`;
        style.textContent = `
            #${ROOT_ID} {
                position: relative;
                display: inline-flex;
                align-items: stretch;
                margin-left: 8px;
                vertical-align: middle;
            }
            #${ROOT_ID} > .github-ai-main,
            #${ROOT_ID} > .github-ai-toggle {
                display: inline-flex;
                align-items: center;
                min-height: 32px;
                box-sizing: border-box;
                border: 1px solid var(--borderColor-default, #d0d7de);
                color: var(--fgColor-default, #1f2328);
                background: var(--button-default-bgColor-rest, #f6f8fa);
                font: 500 12px/20px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
                cursor: pointer;
                text-decoration: none;
            }
            #${ROOT_ID} > .github-ai-main {
                padding: 5px 12px;
                border-radius: 6px 0 0 6px;
            }
            #${ROOT_ID} > .github-ai-toggle {
                justify-content: center;
                width: 30px;
                padding: 5px 6px;
                margin-left: -1px;
                border-radius: 0 6px 6px 0;
            }
            #${ROOT_ID} > .github-ai-main:hover,
            #${ROOT_ID} > .github-ai-toggle:hover {
                background: var(--button-default-bgColor-hover, #eaeef2);
            }
            #${MENU_ID} {
                position: absolute;
                top: calc(100% + 6px);
                right: 0;
                z-index: 1000;
                display: none;
                min-width: 220px;
                overflow: hidden;
                border: 1px solid var(--borderColor-default, #d0d7de);
                border-radius: 6px;
                background: var(--overlay-bgColor, #ffffff);
                box-shadow: 0 8px 24px rgba(31, 35, 40, .15);
            }
            #${MENU_ID}.is-open {
                display: block;
            }
            #${MENU_ID} a {
                display: block;
                padding: 9px 12px;
                color: var(--fgColor-default, #1f2328);
                text-decoration: none;
                font-size: 13px;
                line-height: 18px;
            }
            #${MENU_ID} a:hover {
                background: var(--bgColor-neutral-muted, #f6f8fa);
            }
            #${MENU_ID} small {
                display: block;
                color: var(--fgColor-muted, #656d76);
                font-size: 11px;
            }
        `;
        document.head.appendChild(style);
    }

    function createMenu(repository) {
        const menu = document.createElement('div');
        menu.id = MENU_ID;
        menu.setAttribute('role', 'menu');

        for (const service of services) {
            const item = document.createElement('a');
            item.href = service.buildUrl(repository.owner, repository.repo);
            item.target = '_blank';
            item.rel = 'noopener noreferrer';
            item.setAttribute('role', 'menuitem');

            const name = document.createElement('span');
            name.textContent = service.name;
            const description = document.createElement('small');
            description.textContent = service.description;

            item.append(name, description);
            item.addEventListener('click', () => menu.classList.remove('is-open'));
            menu.appendChild(item);
        }

        return menu;
    }

    function createButton(repository) {
        const root = document.createElement('span');
        root.id = ROOT_ID;
        root.dataset.repository = `${repository.owner}/${repository.repo}`;

        const main = document.createElement('a');
        main.className = 'github-ai-main';
        main.href = services[0].buildUrl(repository.owner, repository.repo);
        main.target = '_blank';
        main.rel = 'noopener noreferrer';
        main.textContent = '🤖 AI Analysis';
        main.setAttribute('aria-label', 'Open AI repository analysis');

        const toggle = document.createElement('button');
        toggle.className = 'github-ai-toggle';
        toggle.type = 'button';
        toggle.textContent = '▾';
        toggle.setAttribute('aria-label', 'More AI analysis services');
        toggle.setAttribute('aria-expanded', 'false');

        const menu = createMenu(repository);
        toggle.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation();
            const open = menu.classList.toggle('is-open');
            toggle.setAttribute('aria-expanded', String(open));
        });

        root.append(main, toggle, menu);
        return root;
    }

    function insertButton() {
        const repository = getRepository();
        const existing = document.getElementById(ROOT_ID);

        if (!repository) {
            existing?.remove();
            return;
        }

        if (existing) {
            const current = `${repository.owner}/${repository.repo}`;
            if (existing.dataset.repository === current) {
                return;
            }
            existing.remove();
        }

        const container = getActionsContainer();
        const starAnchor = getStarAnchor();
        if (!container && !starAnchor) {
            console.warn(`${DEBUG_PREFIX} Star/action anchor not found`, window.location.href);
            return;
        }

        addStyles();
        const button = createButton(repository);

        if (container?.matches('ul')) {
            const listItem = document.createElement('li');
            listItem.appendChild(button);

            if (starAnchor?.tagName === 'LI' && starAnchor.parentElement === container) {
                starAnchor.insertAdjacentElement('afterend', listItem);
                console.debug(`${DEBUG_PREFIX} inserted after Star list item`, repository);
            } else {
                container.appendChild(listItem);
                console.debug(`${DEBUG_PREFIX} inserted at end of actions`, repository);
            }
        } else if (starAnchor) {
            starAnchor.insertAdjacentElement('afterend', button);
            console.debug(`${DEBUG_PREFIX} inserted after Star action`, repository);
        } else {
            container.appendChild(button);
            console.debug(`${DEBUG_PREFIX} inserted into fallback actions`, repository);
        }
    }

    let scheduled = false;
    function scheduleInsert(delay = 100) {
        if (scheduled) {
            return;
        }
        scheduled = true;
        window.setTimeout(() => {
            scheduled = false;
            try {
                insertButton();
            } catch (error) {
                console.error(`${DEBUG_PREFIX} insertion failed`, error);
            }
        }, delay);
    }

    function handleNavigation() {
        document.getElementById(ROOT_ID)?.remove();
        scheduleInsert(150);
    }

    for (const eventName of ['turbo:load', 'pjax:end', 'popstate']) {
        document.addEventListener(eventName, handleNavigation);
    }
    window.addEventListener('github-navigation', handleNavigation);

    for (const method of ['pushState', 'replaceState']) {
        const original = history[method];
        history[method] = function (...args) {
            const result = original.apply(this, args);
            window.dispatchEvent(new Event('github-navigation'));
            return result;
        };
    }

    document.addEventListener('click', (event) => {
        const menu = document.getElementById(MENU_ID);
        const root = document.getElementById(ROOT_ID);
        if (menu && root && !root.contains(event.target)) {
            menu.classList.remove('is-open');
        }
    });

    const observer = new MutationObserver(() => {
        if (!document.getElementById(ROOT_ID)) {
            scheduleInsert(150);
        }
    });

    function start() {
        observer.observe(document.documentElement, { childList: true, subtree: true });
        scheduleInsert(0);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start, { once: true });
    } else {
        start();
    }
})();

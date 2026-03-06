// ==UserScript==
// @name         网页内嵌开发者工具 (ScriptCat版)
// @namespace    http://tampermonkey.net/
// @version      1.0
// @description  由于浏览器安全限制，脚本无法直接打开系统的 F12 控制台。本脚本通过注入 Eruda，在页面内实现一个功能强大的开发者工具面板。
// @author       Assistant
// @match        *://*/*
// @grant        GM_addStyle
// @grant        GM_notification
// @grant        GM_setClipboard
// @require      https://cdn.jsdelivr.net/npm/eruda
// ==/UserScript==

(function() {
    'use strict';

    // 1. 初始化 Eruda (网页内嵌入式控制台)
    function initDevTools() {
        if (typeof eruda !== 'undefined') {
            eruda.init();
            // 默认隐藏，等待手动打开
            eruda.hide();
            console.log('Eruda 开发者工具已加载。点击右下角设置按钮或使用控制面板打开。');
        }
    }

    // 2. 添加控制面板样式
    GM_addStyle(`
        #dev-helper-panel {
            position: fixed;
            bottom: 20px;
            right: 20px;
            z-index: 10000;
            background: #fff;
            border: 1px solid #007bff;
            padding: 10px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.2);
            font-family: sans-serif;
            display: flex;
            flex-direction: column;
            gap: 8px;
        }
        .dev-btn {
            background: #007bff;
            color: white;
            border: none;
            padding: 8px 12px;
            border-radius: 4px;
            cursor: pointer;
            font-size: 13px;
            font-weight: bold;
            transition: all 0.2s;
        }
        .dev-btn:hover { background: #0056b3; }
        .dev-btn.active { background: #ffc107; color: #333; }
        .dev-hint { font-size: 11px; color: #666; text-align: center; }
        .selector-highlight { outline: 2px dashed #ffc107 !important; cursor: crosshair !important; }
    `);

    // 3. 生成选择器逻辑
    function getSelector(el) {
        if (!(el instanceof Element)) return;
        const path = [];
        while (el.nodeType === Node.ELEMENT_NODE) {
            let selector = el.nodeName.toLowerCase();
            if (el.id) {
                selector += '#' + el.id;
                path.unshift(selector);
                break;
            } else {
                let sibling = el;
                let nth = 1;
                while (sibling = sibling.previousElementSibling) {
                    if (sibling.nodeName.toLowerCase() === selector) nth++;
                }
                if (nth !== 1) selector += `:nth-of-type(${nth})`;
            }
            path.unshift(selector);
            el = el.parentNode;
        }
        return path.join(' > ');
    }

    // 4. 创建控制按钮
    const panel = document.createElement('div');
    panel.id = 'dev-helper-panel';
    panel.innerHTML = `
        <button id="toggle-dev-btn" class="dev-btn">打开内嵌控制台</button>
        <button id="picker-btn" class="dev-btn">复制元素路径 (Picker)</button>
        <div class="dev-hint">提示: 真实 F12 请按键盘 F12</div>
    `;
    document.body.appendChild(panel);

    const toggleBtn = document.getElementById('toggle-dev-btn');
    const pickerBtn = document.getElementById('picker-btn');
    let isOpen = false;
    let isPicking = false;
    let lastHighlightEl = null;

    // 控制台切换
    toggleBtn.addEventListener('click', () => {
        if (typeof eruda === 'undefined') {
            GM_notification({ title: '错误', text: '开发者工具库加载失败，请检查网络连接' });
            return;
        }
        if (!isOpen) {
            eruda.show();
            toggleBtn.innerText = '隐藏内嵌控制台';
            toggleBtn.style.background = '#6c757d';
        } else {
            eruda.hide();
            toggleBtn.innerText = '打开内嵌控制台';
            toggleBtn.style.background = '#007bff';
        }
        isOpen = !isOpen;
    });

    // Picker 模式逻辑
    function onMouseOver(e) {
        if (!isPicking) return;
        if (lastHighlightEl) lastHighlightEl.classList.remove('selector-highlight');
        e.target.classList.add('selector-highlight');
        lastHighlightEl = e.target;
    }

    function onMouseClick(e) {
        if (!isPicking) return;
        e.preventDefault();
        e.stopPropagation();
        
        const selector = getSelector(e.target);
        GM_setClipboard(selector);
        GM_notification({ title: '已复制选择器', text: selector, timeout: 3000 });
        
        stopPicking();
    }

    function startPicking() {
        isPicking = true;
        pickerBtn.classList.add('active');
        pickerBtn.innerText = '正在选择 (点击元素复制)';
        document.addEventListener('mouseover', onMouseOver, true);
        document.addEventListener('click', onMouseClick, true);
    }

    function stopPicking() {
        isPicking = false;
        pickerBtn.classList.remove('active');
        pickerBtn.innerText = '复制元素路径 (Picker)';
        if (lastHighlightEl) lastHighlightEl.classList.remove('selector-highlight');
        document.removeEventListener('mouseover', onMouseOver, true);
        document.removeEventListener('click', onMouseClick, true);
    }

    pickerBtn.addEventListener('click', () => {
        if (!isPicking) startPicking();
        else stopPicking();
    });

    // 初始化
    initDevTools();

})();

(async function () {
    var container = document.querySelector('.lab-github-readme, .lab2-github-readme, .lab3-github-readme, .lab4-github-readme');
    if (!container) {
        return;
    }

    var lab = container.dataset.labId || (container.classList.contains('lab4-github-readme') ? 'lab4' :
        container.classList.contains('lab3-github-readme') ? 'lab3' : 'lab2');
    var labName = 'Lab ' + lab.slice(3);
    var status = container.querySelector('.lab-readme-status, .' + lab + '-readme-status');
    var sectionPrefix = container.dataset.sectionNumbers === 'decimal'
        ? /^\s*(?:[IVXLCDM]+[.:]|\d+(?:\.\d+)*[.:]?)\s+/
        : /^\s*[IVXLCDM]+[.:]\s*/;
    var examplesTemplate = document.getElementById(lab + '-video-examples');
    var controller = new AbortController();
    var timeout = setTimeout(function () { controller.abort(); }, 15000);

    function showError(message) {
        status.className = 'lab-readme-error ' + lab + '-readme-error';
        status.setAttribute('role', 'alert');
        status.textContent = message + ' ';
        var link = document.createElement('a');
        link.href = container.dataset.readmePage;
        link.textContent = 'Read ' + labName + ' on GitHub.';
        status.appendChild(link);
    }

    function terminalCommands(text) {
        // Unknown shell syntax stays together rather than guessing execution boundaries.
        if (/#!|[;&|`]|<<|\$\(/.test(text)) {
            return null;
        }
        var commands = [];
        var pending = '';
        var continuation = false;
        var lines = text.match(/[^\n]*\n|[^\n]+$/g) || [];
        for (var index = 0; index < lines.length; index += 1) {
            var line = lines[index];
            var value = line.trim();
            if (!continuation && (!value || value.charAt(0) === '#')) {
                pending += line;
                continue;
            }
            if (!continuation &&
                !/^(?:mkdir|cd|colcon|docker|source|ros2|git|gh|bringup|rviz2|wc|awk|head)(?:\s|$)/.test(value)) {
                return null;
            }
            var unquoted = value.replace(/'[^']*'|"(?:\\.|[^"\\])*"/g, '');
            if (/['"]/.test(unquoted)) {
                return null;
            }
            pending += line;
            continuation = /\\\r?\n?$/.test(line);
            if (!continuation) {
                commands.push(pending);
                pending = '';
            }
        }
        if (continuation || !commands.length) {
            return null;
        }
        commands[commands.length - 1] += pending;
        return commands;
    }

    function addCodeCopyButtons() {
        var buttons = [];
        container.querySelectorAll('pre').forEach(function (pre, index) {
            var code = pre.querySelector(':scope > code');
            if (!code || pre.closest('.lab-readme-code-block')) {
                return;
            }
            var language = (code.className.match(/(?:^|\s)language-([\w-]+)/) || [])[1] || '';
            var shell = /^(?:bash|sh|shell|zsh|console|shell-session)$/.test(language);
            var previous = pre.previousElementSibling;
            var output = /^(?:output|console-output)$/.test(language) ||
                (shell && previous && /^you should see\b.*\blisted\s*:/i.test(previous.textContent.trim()));
            var transcript = shell && /(?:^|\n)\s*(?:\$\s|[\w.-]+@\S*[#$]\s)/.test(code.textContent);
            var commands = shell && !output && !transcript ? terminalCommands(code.textContent) : null;
            var kind = output ? 'output' : transcript ? 'transcript' : commands ? 'command' : 'code';
            var label = output ? 'Example output' : transcript ? 'Terminal transcript' :
                commands ? 'Terminal command' : language ? language + ' code' : 'Code';
            var parts = commands || [code.textContent];
            var fragment = document.createDocumentFragment();
            parts.forEach(function (part, partIndex) {
                var wrapper = document.createElement('div');
                wrapper.className = 'lab-readme-code-block';
                wrapper.dataset.sourceCodeBlock = String(index);
                wrapper.dataset.codeKind = kind;
                var toolbar = document.createElement('div');
                toolbar.className = 'lab-readme-code-toolbar';
                var caption = document.createElement('span');
                caption.textContent = label;
                toolbar.appendChild(caption);

                if (!output && !transcript) {
                    var button = document.createElement('button');
                    button.className = 'lab-readme-copy';
                    button.type = 'button';
                    var copyLabel = commands ? 'Copy command' : 'Copy code';
                    button.title = copyLabel;
                    button.setAttribute('aria-label', copyLabel + ' ' + (index + 1) + '.' + (partIndex + 1));
                    button.innerHTML = '<svg class="lab-readme-copy-icon" viewBox="0 0 24 24" aria-hidden="true">' +
                        '<rect x="8" y="8" width="12" height="12" rx="2"></rect>' +
                        '<path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"></path></svg>' +
                        '<svg class="lab-readme-copied-icon" viewBox="0 0 24 24" aria-hidden="true">' +
                        '<path d="m5 12 4 4L19 6"></path></svg>';
                    toolbar.appendChild(button);
                    buttons.push(button);
                }

                var block = pre.cloneNode(false);
                var content = code.cloneNode(false);
                if (partIndex > 0) {
                    block.removeAttribute('id');
                    content.removeAttribute('id');
                }
                content.textContent = part;
                block.appendChild(content);
                var feedback = document.createElement('span');
                feedback.className = 'lab-readme-copy-status';
                feedback.setAttribute('role', 'status');
                feedback.setAttribute('aria-live', 'polite');
                feedback.setAttribute('aria-atomic', 'true');
                wrapper.append(toolbar, block, feedback);
                fragment.appendChild(wrapper);
            });
            pre.replaceWith(fragment);
        });
        if (!buttons.length) {
            return;
        }
        var feedbackTimers = new WeakMap();
        function showCopyResult(button, copied) {
            var wrapper = button.closest('.lab-readme-code-block');
            var feedback = wrapper.querySelector('.lab-readme-copy-status');
            clearTimeout(feedbackTimers.get(button));
            button.dataset.copyState = copied ? 'copied' : 'error';
            button.title = copied ? 'Copied!' : 'Copy failed';
            wrapper.classList.toggle('lab-readme-copy-failed', !copied);
            feedback.textContent = copied ? 'Copied to clipboard.' :
                'Copy failed. Select and copy the code manually.';
            if (copied) {
                feedbackTimers.set(button, setTimeout(function () {
                    delete button.dataset.copyState;
                    button.title = wrapper.dataset.codeKind === 'command' ? 'Copy command' : 'Copy code';
                    feedback.textContent = '';
                }, 2000));
            }
        }
        async function copyText(text) {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(text);
                return;
            }
            var input = document.createElement('textarea');
            input.value = text;
            input.readOnly = true;
            input.style.cssText = 'position:fixed;left:-10000px;top:0';
            document.body.appendChild(input);
            try {
                input.select();
                if (!document.execCommand('copy')) {
                    throw new Error('Clipboard copy was rejected.');
                }
            } finally {
                input.remove();
            }
        }
        buttons.forEach(function (button) {
            button.addEventListener('click', function () {
                button.disabled = true;
                var text = button.closest('.lab-readme-code-block').querySelector('pre > code').textContent;
                copyText(text).then(function () {
                    showCopyResult(button, true);
                }, function () {
                    showCopyResult(button, false);
                }).finally(function () {
                    button.disabled = false;
                    button.focus({ preventScroll: true });
                });
            });
        });
    }

    try {
        if (!window.marked || !window.DOMPurify) {
            throw new Error('The Markdown renderer could not be loaded.');
        }

        var response = await fetch(container.dataset.readmeUrl, {
            cache: 'no-store',
            signal: controller.signal
        });
        if (!response.ok) {
            throw new Error('README request failed (HTTP ' + response.status + ').');
        }
        var markdown = await response.text();
        var parsed = new DOMParser().parseFromString(
            DOMPurify.sanitize(marked.parse(markdown)), 'text/html'
        );

        parsed.querySelectorAll('a[href]').forEach(function (link) {
            var href = link.getAttribute('href');
            if (href && href.charAt(0) !== '#') {
                var target = new URL(href, container.dataset.readmePage);
                // Keep this legacy coursekit tutorial link inside the current site.
                if (lab === 'lab2' && target.origin === 'https://weber-agv.github.io' &&
                    target.pathname === '/f1tenth_coursekit/tutorials/ModuleA/aeb/aeb_package.html') {
                    target = new URL('../../tutorials/ModuleA/aeb/aeb_package.html' +
                        target.search + target.hash, document.baseURI);
                }
                link.href = target.href;
            }
        });
        parsed.querySelectorAll('img[src]').forEach(function (image) {
            image.src = new URL(image.getAttribute('src'), container.dataset.readmeUrl).href;
        });

        var usedIds = new Set(Array.from(document.querySelectorAll('[id]'), function (element) {
            return element.id;
        }));
        if (examplesTemplate) {
            usedIds.add(lab + '-video-title');
        }
        parsed.querySelectorAll('h1, h2, h3, h4, h5, h6').forEach(function (heading) {
            var slug = heading.textContent.toLowerCase()
                .replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, '')
                .replace(/ /g, '-');
            var id = slug;
            var suffix = 0;
            while (usedIds.has(id)) {
                suffix += 1;
                id = slug + '-' + suffix;
            }
            usedIds.add(id);
            heading.id = id;
        });

        // Lab 4's numbered main sections are partly authored as h3 headings.
        if (lab === 'lab4') {
            parsed.body.querySelectorAll(':scope > h3').forEach(function (heading) {
                if (!/^\s*[IVXLCDM]+[.:]\s+/.test(heading.textContent)) {
                    return;
                }
                var mainHeading = parsed.createElement('h2');
                Array.from(heading.attributes).forEach(function (attribute) {
                    mainHeading.setAttribute(attribute.name, attribute.value);
                });
                while (heading.firstChild) {
                    mainHeading.appendChild(heading.firstChild);
                }
                heading.replaceWith(mainHeading);
            });
        }

        var boundaries = Array.from(parsed.body.children).filter(function (element) {
            return element.matches('h1, h2');
        });
        var midpoint = parsed.body.textContent.length / 2;
        var offset = 0;
        var closestDistance = Infinity;
        var insertionPoint = null;
        Array.from(parsed.body.children).forEach(function (element) {
            if (boundaries.includes(element)) {
                var distance = Math.abs(offset - midpoint);
                if (distance < closestDistance) {
                    closestDistance = distance;
                    insertionPoint = element;
                }
            }
            offset += element.textContent.length;
        });
        if (container.dataset.examplesBefore) {
            insertionPoint = boundaries.find(function (heading) {
                return heading.textContent.replace(sectionPrefix, '').trim() ===
                    container.dataset.examplesBefore;
            }) || insertionPoint;
        }
        if (examplesTemplate) {
            var examples = examplesTemplate.content.cloneNode(true);
            parsed.body.insertBefore(examples, insertionPoint);
        }

        document.querySelectorAll('template[data-readme-after-section]').forEach(function (template) {
            var heading = parsed.getElementById(template.dataset.readmeAfterSection);
            if (!heading || heading.parentElement !== parsed.body || !heading.matches('h2')) {
                throw new Error('Screenshot section not found: ' + template.dataset.readmeAfterSection + '.');
            }
            var nextSection = heading.nextElementSibling;
            while (nextSection && !nextSection.matches('h1, h2')) {
                nextSection = nextSection.nextElementSibling;
            }
            parsed.body.insertBefore(template.content.cloneNode(true), nextSection);
        });

        var romanDigits = [
            [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'],
            [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
            [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']
        ];
        parsed.body.querySelectorAll(':scope > h2, :scope > .' + lab + '-video-examples > h2')
            .forEach(function (heading, index) {
                var number = index + 1;
                var numeral = '';
                romanDigits.forEach(function (digit) {
                    while (number >= digit[0]) {
                        numeral += digit[1];
                        number -= digit[0];
                    }
                });

                // Replace the authored prefix without changing inline markup or original anchor IDs.
                var prefix = heading.textContent.match(sectionPrefix);
                var remaining = prefix ? prefix[0].length : 0;
                var walker = parsed.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
                var text;
                while (remaining > 0 && (text = walker.nextNode())) {
                    var length = Math.min(remaining, text.length);
                    text.deleteData(0, length);
                    remaining -= length;
                }
                heading.insertBefore(parsed.createTextNode(numeral + '. '), heading.firstChild);
            });

        var pageTitle = document.querySelector('.' + lab + '-page > h1');
        var readmeTitle = parsed.body.querySelector(':scope > h1');
        if (pageTitle && readmeTitle &&
            (container.dataset.readmeTitle || pageTitle.textContent).replace(/[^\p{L}\p{N}]/gu, '').toLowerCase() ===
            readmeTitle.textContent.replace(/[^\p{L}\p{N}]/gu, '').toLowerCase()) {
            pageTitle.id = readmeTitle.id;
            readmeTitle.remove();
        }
        container.replaceChildren.apply(container, Array.from(parsed.body.childNodes));
        addCodeCopyButtons();

        if (window.location.hash) {
            var anchor = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
            if (anchor && (container.contains(anchor) || anchor === pageTitle)) {
                anchor.scrollIntoView();
            }
        }
    } catch (error) {
        showError(error.name === 'AbortError'
            ? 'The ' + labName + ' instructions took too long to load.'
            : 'Could not load the ' + labName + ' instructions: ' + error.message);
        return;
    } finally {
        clearTimeout(timeout);
    }

    try {
        // Sphinx may omit MathJax on pages whose math arrives after the build
        if (!window.MathJax) {
            window.MathJax = {
                tex: {
                    inlineMath: [['$', '$'], ['\\(', '\\)']],
                    displayMath: [['$$', '$$'], ['\\[', '\\]']],
                    processEscapes: true
                }
            };
            await new Promise(function (resolve, reject) {
                var script = document.createElement('script');
                var timer = setTimeout(function () {
                    reject(new Error('MathJax took too long to load.'));
                }, 15000);
                script.src = 'https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-mml-chtml.js';
                script.onload = function () {
                    clearTimeout(timer);
                    resolve();
                };
                script.onerror = function () {
                    clearTimeout(timer);
                    reject(new Error('MathJax could not be loaded.'));
                };
                document.head.appendChild(script);
            });
        }
        if (MathJax.startup && MathJax.startup.promise) {
            await MathJax.startup.promise;
        }
        if (!MathJax.typesetPromise) {
            throw new Error('MathJax is not ready.');
        }
        await MathJax.typesetPromise([container]);
    } catch (error) {
        var warning = document.createElement('p');
        warning.className = 'lab-readme-error ' + lab + '-readme-error';
        warning.setAttribute('role', 'alert');
        warning.textContent = 'Math rendering failed: ' + error.message;
        container.prepend(warning);
    }
}());

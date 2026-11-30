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

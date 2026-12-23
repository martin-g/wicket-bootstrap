/*!
 * Bootstrap Confirmation
 * Based on bootstrap-confirmation (v4.2.1)
 * @copyright 2013 Nimit Suwannagate <ethaizone@hotmail.com>
 * @copyright 2014-2021 Damien "Mistic" Sorel <contact@git.strangeplanet.fr>
 * @license Apache License, Version 2.0
 * jQuery-free version by solomax
 */
(() => {
    'use strict';

    const NAME = 'confirmation';
    const VERSION = '5.0.0';
    const DATA_KEY = `bs.${NAME}`;
    const EVENT_KEY = `.${DATA_KEY}`;
    const BTN_CLASS_BASE = 'h-100 d-flex align-items-center';
    const BTN_CLASS_DEFAULT = 'btn btn-sm';

    const EVENT_SHOWN = `shown${EVENT_KEY}`;
    const EVENT_CLICK = `click${EVENT_KEY}`;
    const EVENT_CONFIRMED = `confirmed${EVENT_KEY}`;
    const EVENT_CANCELED = `canceled${EVENT_KEY}`;
    const EVENT_KEYUP = `keyup`;

    const noop = () => { };
    const camelCase = str => str.replace(/-([a-z])/g, (m, c) => c.toUpperCase());
    const dataAttributes = element => {
        const result = {};
        if (!element) {
            return result;
        }
        for (const [attr, value] of Object.entries(element.dataset)) {
            let v = value;
            if (v === 'true') {
                v = true;
            } else if (v === 'false') {
                v = false;
            } else if (v !== '') {
                const n = Number(value);
                if (!Number.isNaN(n)) {
                    v = n;
                }
            }
            if (typeof(v) === 'string' && v.length > 0) {
                if (v[0] === '[') {
                    try {
                        v = JSON.parse(v);
                    } catch { /* keep string */ }
                } else if (v[0] === '{') {
                    try {
                        v = JSON.parse(v);
                    } catch { /* keep string */ }
                }
            }
            result[camelCase(attr)] = v;
        }
        return result;
    };
    const hasJquery = () => window.jQuery && !document.body.hasAttribute('data-bs-no-jquery');
    const triggerEvent = (element, eventName, args) => {
        element.dispatchEvent(new CustomEvent(eventName, {
            bubbles: true,
            cancelable: true,
            detail: ['bypassConfirm', ...args]
        }));
        // Bridge namespaced custom events (e.g. confirmed.bs.confirmation) to jQuery / Wicket.Event.add
        if (hasJquery() && eventName.includes('.')) {
            window.jQuery(element).trigger(eventName, args);
        }
    }

    const DefaultType = {
        ...bootstrap.Popover.DefaultType,
        singleton: 'boolean',
        popout: 'boolean',
        copyAttributes: '(string|array)',
        onConfirm: 'function',
        onCancel: 'function',
        btnOkClass: 'string',
        btnOkLabel: 'string',
        btnOkIconClass: 'string',
        btnOkIconContent: 'string',
        btnCancelClass: 'string',
        btnCancelLabel: 'string',
        btnCancelIconClass: 'string',
        btnCancelIconContent: 'string',
        buttons: 'array'
    };

    const Default = {
        ...bootstrap.Popover.Default,
        _attributes: {},
        _selector: null,
        placement: 'top',
        title: 'Are you sure?',
        trigger: 'click',
        confirmationEvent: undefined,
        content: '',
        singleton: false,
        popout: false,
        copyAttributes: 'href target',
        onConfirm: noop,
        onCancel: noop,
        btnOkClass: `${BTN_CLASS_DEFAULT} btn-primary`,
        btnOkLabel: 'Yes',
        btnOkIconClass: '',
        btnOkIconContent: '',
        btnCancelClass: `${BTN_CLASS_DEFAULT} btn-secondary`,
        btnCancelLabel: 'No',
        btnCancelIconClass: '',
        btnCancelIconContent: '',
        buttons: [],
        // @formatter:off
        template: `
        <div class="popover confirmation" role="tooltip">
            <div class="popover-arrow confirmation-arrow"></div>
            <h3 class="popover-header"></h3>
            <div class="popover-body"></div>
            <div class="confirmation-buttons text-center">
            <div class="btn-group"></div>
            </div>
        </div>` // @formatter:on
    };

    if (Default.whiteList) {
        Default.whiteList['*'].push('data-apply', 'data-dismiss');
    }

    const Selector = {
        BUTTONS: '.confirmation-buttons .btn-group'
    };
    const Keymap = {
        13: 'Enter',
        27: 'Escape',
        39: 'ArrowRight',
        40: 'ArrowDown'
    };

    // keep track of the last opened confirmation for keyboard navigation
    let activeConfirmation;

    class Confirmation extends bootstrap.Popover {
        constructor(element, config) {
            super(element, config);

            if ((this.config.popout || this.config.singleton) && !this.config.rootSelector) {
                throw new Error('The rootSelector option is required to use popout and singleton features.');
            } // keep trace of selectors
            const origTitle = element.getAttribute('data-bs-original-title');
            if (origTitle) {
                element.setAttribute('title', origTitle);
            }
            element.setAttribute('data-bs-original-title', '');

            this._isDelegate = false;

            if (config.selector) {
                // container of buttons
                config._selector = config.rootSelector + ' ' + config.selector;
                this.config._selector = config._selector;
            } else if (config._selector) {
                // children of container
                this.config._selector = config._selector;
                this._isDelegate = true;
            } else {
                // standalone
                this.config._selector = config.rootSelector;
            }

            if (this.config.confirmationEvent === undefined) {
                this.config.confirmationEvent = this.config.trigger;
            }

            if (!this.config.selector) {
                this._copyAttributes();
            }
            element._confirmation = this;
        }

        /**
         * @override
         */
        _isWithContent() {
            return true;
        }

        /**
         * @override
         * @param content required data
         */
        _createTipElement(content) {
            const tip = super._createTipElement(content);
            tip.classList.add('bs-popover-auto'); // required to display arrow

            if (this.config.buttons.length > 0) {
                this._setButtons(tip, this.config.buttons);
            } else {
                this._setStandardButtons(tip);
            }
            const hasBody = tip.querySelector('.popover-body') !== null;
            const buttonsEl = tip.querySelector('.confirmation-buttons');
            if (buttonsEl) {
                buttonsEl.classList.add(...(hasBody ? ['mb-2', 'ms-2', 'me-2'] : ['m-2']));
            }
            return tip;
        }

        _removePopoutListener() {
            if (this._onPopoutClick) {
                document.body.removeEventListener('click', this._onPopoutClick, {capture: true});
                delete this._onPopoutClick;
            }
        }
        /**
         * @override
         */
        dispose() {
            this._element.removeEventListener(this.config.trigger, this._confirmListener);
            this._cleanKeyupEvent();

            if (this._element) {
                this._removePopoutListener();
                const element = this._element;
                super.dispose();
                delete element._confirmation;
                delete this.config;
            }
        }

        /**
         * @override
         */
        _enter() {
            this._setupKeyupEvent();
            super._enter();
            if (this.config.singleton) {
                this._hideAllExcept(this._element);
            }
            // manage popout
            if (!this._isDelegate && this.config.popout && !this._onPopoutClick) {
                document.body.addEventListener('click', this._onPopoutClick = event => {
                    if (event.target.closest(this.config._selector)) {
                        return;
                    }
                    // close all confirmations already initialized
                    this._hideAll();
                    this._removePopoutListener();
                }, {capture: true});
            }
        }

        /**
         * @override
         */
        hide(callback) {
            this._cleanKeyupEvent();
            this._removePopoutListener();

            super.hide(callback);
        }

        // Private
        /**
         * Build configuration object
         * Bootstrap standard is to give priority to JS config over data attributes,
         * but for Confirmation we prefer data attributes
         * @override
         * @param config
         * @return {*}
         * @private
         */
        _getConfig(_config) {
            // FIXME TODO !!!! bootstrap 5+ natively understands `data-bs` prefixed props only
            const config = super._getConfig(_config);

            const dataAttrs = dataAttributes(this._element);
            /* commented out, please see FIXME TODO above
            Object.keys(dataAttrs).forEach(dataKey => {
                if (dataKey.startsWith('btn')) {
                    delete dataAttrs[dataKey];
                }
            });
            */
            this.config = { ...config, ...dataAttrs };
            return this.config;
        }

        /**
         * Copy the value of `copyAttributes` on the config object
         * @override
         * @private
         */
        _copyAttributes() {
            this.config._attributes = {};

            if (this.config.copyAttributes) {
                if (typeof(this.config.copyAttributes) === 'string') {
                    this.config.copyAttributes = this.config.copyAttributes.split(' ');
                }
            } else {
                this.config.copyAttributes = [];
            }

            this.config.copyAttributes.forEach(attr => {
                const value = this._element.getAttribute(attr);
                if (value !== null) {
                    this.config._attributes[attr] = value;
                }
            }, this);
        }

        _confirmListener(event) {
            // 1. Pass straight through if this is our confirmed CustomEvent
            if (Array.isArray(event.detail) && event.detail.length > 0
                && event.detail[0] === 'bypassConfirm')
            {
                event.detail.splice(0, 1);
                return;
            }

            // 2. Find nearest confirmable element up the DOM tree
            let confirm = Confirmation.getInstance(event.currentTarget);

            if (!confirm) {
                return;
            }
            if (confirm.config.selector) {
                const arr = [...event.currentTarget.querySelectorAll(confirm.config.selector)]
                    .filter(el => el.contains(event.target));
                if (arr.length === 0) {
                    return;
                }
                confirm = Confirmation.getOrCreateInstance(arr[0], confirm._getDelegateConfig());
            }

            // 3. Block all listeners and native default action
            event.preventDefault();
            event.stopImmediatePropagation();

            // 4. Ask for confirmation and dispatch CustomEvent with bypass flag
            confirm.toggle();
        }
        /**
         * @override
         * We will NOT set bootstrap.Tooltip listener, but will register custom hook
         */
        _setListeners() {
            this._element.addEventListener(this.config.trigger, this._confirmListener, {capture: true});
        }

        /**
         * Hides every initialized confirmation.
         * @private
         */
        _hideAll() {
            document.querySelectorAll(this.config._selector).forEach(el => {
                const inst = Confirmation.getInstance(el);
                if (inst) {
                    inst.hide();
                }
            });
        }

        /**
         * Hides every initialized confirmation except the one on the given element.
         * @param element
         * @private
         */
        _hideAllExcept(element) {
            document.querySelectorAll(this.config._selector).forEach(el => {
                const inst = Confirmation.getInstance(el);
                if (inst && el !== element) {
                    inst.hide();
                }
            });
        }

        /**
         * Init the standard ok/cancel buttons
         * @private
         */
        _setStandardButtons(tip) {
            const buttons = [{
                'class': this.config.btnOkClass,
                label: this.config.btnOkLabel,
                iconClass: this.config.btnOkIconClass,
                iconContent: this.config.btnOkIconContent,
                attr: this.config._attributes
            }, {
                'class': this.config.btnCancelClass,
                label: this.config.btnCancelLabel,
                iconClass: this.config.btnCancelIconClass,
                iconContent: this.config.btnCancelIconContent,
                cancel: true
            }];

            this._setButtons(tip, buttons);
        }

        /**
         * Init the buttons
         * @param buttons
         * @private
         */
        _setButtons(tip, buttons) {
            const self = this;
            const group = tip.querySelector(Selector.BUTTONS);
            group.innerHTML = '';

            buttons.forEach(button => {
                const btn = document.createElement('a');
                btn.href = '#';
                btn.classList.add(...BTN_CLASS_BASE.split(' '));
                const btnClass = button['class'] || `${BTN_CLASS_DEFAULT} btn-secondary`;
                btn.classList.add(...btnClass.split(' '));
                btn.setAttribute('data-buttons-set', 'true');
                btn.textContent = button.label || '';

                const attrs = button.attr || (button.cancel ? null : self.config._attributes);
                if (attrs) {
                    Object.entries(attrs).forEach(([attr, value]) => {
                        if (value !== null && value !== undefined) {
                            btn.setAttribute(attr, value);
                        }
                    });
                }

                if (button.iconClass || button.iconContent) {
                    const icon = document.createElement('i');
                    if (button.iconClass) {
                        icon.classList.add(...button.iconClass.split(' '));
                    }
                    if (button.iconContent) {
                        icon.textContent = button.iconContent;
                    }
                    btn.prepend(icon);
                }

                btn.addEventListener('click', (e) => {
                    if (btn.getAttribute('href') === '#') {
                        e.preventDefault();
                    }

                    if (button.onClick) {
                        button.onClick.call(self._element);
                    }

                    if (button.cancel) {
                        self.config.onCancel.call(self._element, button.value);
                        triggerEvent(self._element, EVENT_CANCELED, [button.value]);
                    } else if (self.config && self._element) {
                        self.config.onConfirm.call(self._element, button.value);
                        triggerEvent(self._element, EVENT_CONFIRMED, [button.value]);
                        triggerEvent(self._element, self.config.confirmationEvent, [true]);
                    }

                    self.hide();
                }, {once: true});
                group.append(btn);
            });
        }

        /**
         * Install the keyboard event handler
         * @private
         */
        _setupKeyupEvent() {
            activeConfirmation = this;
            window.addEventListener(EVENT_KEYUP, this._onKeyup);
        }

        /**
         * Remove the keyboard event handler
         * @private
         */
        _cleanKeyupEvent() {
            if (activeConfirmation === this) {
                activeConfirmation = undefined;
                window.removeEventListener(EVENT_KEYUP, this._onKeyup);
            }
        }

        /**
         * Event handler for keyboard navigation
         * @param event
         * @private
         */
        _onKeyup(event) {
            if (!activeConfirmation) {
                activeConfirmation._cleanKeyupEvent();
                return;
            }

            const key = event.key || (event.keyCode ? Keymap[event.keyCode] : undefined);
            const group = activeConfirmation.tip.querySelector(Selector.BUTTONS);
            const active = group.querySelector('.active');
            let next;

            switch (key) {
                case 'Escape':
                    activeConfirmation.hide();
                    break;

                case 'ArrowRight':
                    if (active && active.nextElementSibling) {
                        next = active.nextElementSibling;
                    } else {
                        next = group.firstElementChild;
                    }
                    if (active) {
                        active.classList.remove('active');
                    }
                    if (next) {
                        next.classList.add('active');
                        next.focus();
                    }
                    break;

                case 'ArrowLeft':
                    if (active && active.previousElementSibling) {
                        next = active.previousElementSibling;
                    } else {
                        const children = group.children;
                        next = children.length ? children[children.length - 1] : null;
                    }
                    if (active) {
                        active.classList.remove('active');
                    }
                    if (next) {
                        next.classList.add('active');
                        next.focus();
                    }
                    break;
            }
        }

        static getInstance(element) {
            return element ? (element._confirmation || null) : null;
        }

        static get VERSION() {
            return VERSION;
        }

        static get Default() {
            return Default;
        }

        static get NAME() {
            return NAME;
        }

        static get DATA_KEY() {
            return DATA_KEY;
        }

        static get EVENT_KEY() {
            return EVENT_KEY;
        }

        static get DefaultType() {
            return DefaultType;
        }

        /**
         * Applies the confirmation behavior to the given elements (or the whole document if omitted).
         * <pre>
         *   confirmation('button.confirm', { title: 'Are you sure?' });
         *   confirmation(document.getElementById('id'));
         *   confirmation(); // all elements with data-confirmation attributes
         * </pre>
         *
         * @param selectorOrElement CSS selector, DOM element, NodeList or array of elements.
         * @param config Configuration object, 'hide', 'dispose' or 'show'.
         */
        static confirmation(selectorOrElement, config) {
            let selector = '[data-confirmation]';
            let nodes = selectorOrElement;
            if (typeof(selectorOrElement) === 'string') {
                selector = selectorOrElement;
                nodes = document.querySelectorAll(selectorOrElement);
            } else if (selectorOrElement instanceof Element) {
                selector = selectorOrElement.id;
                nodes = [selectorOrElement];
            } else if (!selectorOrElement) {
                // no selector: apply to all elements carrying a data-confirmation attribute
                nodes = document.querySelectorAll('[data-confirmation]');
            }

            const elements = Array.from(nodes);
            elements.forEach(element => {
                let data = Confirmation.getInstance(element);

                const _config = typeof(config) === 'object' && config !== null ? config : {};

                if (!data && typeof(config) === 'string' && /dispose|hide/.test(config)) {
                    return;
                }

                if (!data) {
                    if (!_config.rootSelector && (_config.selector || selector)) {
                        _config.rootSelector = _config.selector || selector;
                    }
                    data = new Confirmation(element, _config);
                }

                if (typeof(config) === 'string') {
                    if (typeof(data[config]) === 'function') {
                        data[config]();
                    } else {
                        throw new TypeError(`No method named "${config}"`);
                    }
                }
            });

            return elements;
        }

        static jQueryInterface(config) {
            return this.each(function () {
                const data = Confirmation.getOrCreateInstance(this, config);

                if (typeof(config) !== 'string') {
                    return;
                }

                if (typeof(data[config]) === 'undefined') {
                    throw new TypeError(`No method named "${config}"`);
                }

                data[config]();
            });
        }
    }

    globalThis[NAME] = Confirmation.confirmation;
    globalThis.Confirmation = Confirmation;
    function init() {
        const getjQuery = () => {
            if (hasJquery()) {
                return window.jQuery;
            }
            return null;
        }
        const $ = getjQuery()
        /* istanbul ignore if */
        if ($) {
            const name = Confirmation.NAME;
            const JQUERY_NO_CONFLICT = $.fn[name];
            $.fn[name] = Confirmation.jQueryInterface;
            $.fn[name].Constructor = Confirmation;
            $.fn[name].noConflict = () => {
                $.fn[name] = JQUERY_NO_CONFLICT;
                return Confirmation.jQueryInterface;
            }
        }
    }
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        // DOMContentLoaded has already fired
        init();
    }
})();

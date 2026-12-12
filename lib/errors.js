// Typed errors with user-facing messages shown in the dropdown.

export class CavemanError extends Error {
    constructor(userMessage) {
        super(userMessage);
        this.name = new.target.name;
        this.userMessage = userMessage;
    }
}

export class CavemanNotFoundError extends CavemanError {
    constructor(path) {
        super(`caveman not found at ${path}. Install it or set its path in the preferences.`);
    }
}

export class CommandFailedError extends CavemanError {
    constructor(detail) {
        super(`caveman failed: ${detail}`);
    }
}

export class StatsFormatError extends CavemanError {
    constructor(detail) {
        super(`Unexpected caveman stats output: ${detail}`);
    }
}

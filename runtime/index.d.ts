export declare const SCHEMA_VERSION: 1;
export declare const LIMITS: Readonly<{
    readonly token: 96;
    readonly definitions: 256;
    readonly messageParameters: 16;
    readonly resultBytes: 16384;
    readonly problemBytes: 65536;
    readonly title: 256;
    readonly detail: 2048;
    readonly uriReference: 2048;
}>;
export type Category = 'invalid' | 'unauthenticated' | 'forbidden' | 'not_found' | 'conflict' | 'throttled' | 'unavailable' | 'internal' | 'unclassified';
export type Severity = 'info' | 'warning' | 'error' | 'critical';
export type Retry = 'yes' | 'no' | 'conditional' | 'unknown';
export type Outcome = 'rejected' | 'failed' | 'cancelled' | 'timed_out' | 'uncertain' | 'unknown' | 'not_committed' | 'committed';
export type Resolution = 'recognised' | 'unknown' | 'invalid' | 'incompatible';
export interface Definition {
    readonly inputCode: string;
    readonly code: string;
    readonly category: Category;
    readonly messageKey: string;
    readonly retry: Retry;
    readonly severity?: Severity;
    readonly field?: string;
    readonly correctionMessageKey?: string;
}
export interface Catalogue {
    readonly schemaVersion: 1;
    readonly source: string;
    readonly revision: string;
    readonly definitions: readonly Definition[];
}
export interface MessageParameter {
    readonly name: string;
    readonly value: string | number | boolean;
}
export interface Context {
    readonly outcome?: Outcome;
    readonly retrySafe?: boolean;
    readonly correlation?: string;
    readonly cause?: string;
    readonly parameters?: readonly MessageParameter[];
}
export interface Disclosure {
    readonly publicCode?: boolean;
    readonly publicField?: boolean;
    readonly publicCorrection?: boolean;
    readonly publicParameters?: boolean;
    readonly publicSource?: boolean;
    readonly publicOutcome?: boolean;
    readonly diagnostic?: boolean;
    readonly diagnosticField?: boolean;
    readonly diagnosticCorrection?: boolean;
    readonly diagnosticParameters?: boolean;
    readonly diagnosticCorrelation?: boolean;
    readonly diagnosticCause?: boolean;
    readonly correlation?: boolean;
}
export interface MessageReference {
    readonly key: string;
    readonly field?: string;
    readonly correctionMessageKey?: string;
    readonly parameters?: readonly MessageParameter[];
}
export interface Projection {
    readonly schemaVersion: 1;
    readonly code: string;
    readonly category: Category;
    readonly messageKey: string;
    readonly retry: Retry;
    readonly field?: string;
    readonly correctionMessageKey?: string;
    readonly parameters?: readonly MessageParameter[];
    readonly source?: string;
    readonly outcome?: Outcome;
}
export interface Diagnostic extends Projection {
    readonly outcome: Outcome;
    readonly revision?: string;
    readonly severity?: Severity;
    readonly correlation?: string;
    readonly cause?: string;
}
export interface Result {
    readonly resolution: Resolution;
    readonly public: Projection;
    readonly diagnostic: Diagnostic;
}
export interface NormaliseRequest {
    readonly catalogue: Catalogue;
    readonly inputCode?: unknown;
    readonly context?: Context;
    readonly disclosure?: Disclosure;
}
export type DefinitionResolution = {
    readonly resolution: Exclude<Resolution, 'recognised'>;
} | {
    readonly resolution: 'recognised';
    readonly source: string;
    readonly revision: string;
    readonly definition: Definition;
};
export type Classification = DefinitionResolution & {
    readonly retry: Retry;
    readonly outcome: Outcome;
};
export interface ResponseFacts {
    readonly status: number;
    readonly title: string;
    readonly type?: string;
    readonly detail?: string;
    readonly instance?: string;
}
export interface ProblemDetails extends Projection {
    readonly type: string;
    readonly status: number;
    readonly title: string;
    readonly detail?: string;
    readonly instance?: string;
}
export type FormatResult = {
    readonly state: 'formatted';
    readonly body: ProblemDetails;
} | {
    readonly state: 'fallback';
    readonly reason: 'invalid-public-view' | 'invalid-response-facts' | 'projection-failed';
    readonly body: {
        readonly type: 'about:blank';
        readonly status: 500;
        readonly title: 'Internal Server Error';
    };
};
export declare function resolveDefinition(inputCode: unknown, catalogue: Catalogue): DefinitionResolution;
export declare function qualifyRetryAdvice(value: Definition, context?: Context): Retry;
export declare function classifyError(inputCode: unknown, catalogue: Catalogue, context?: Context): Classification;
export declare function prepareMessageReference(key: unknown, field?: unknown, parameters?: readonly MessageParameter[], correctionMessageKey?: unknown): MessageReference;
export declare function normaliseError(request: NormaliseRequest): Result;
export declare function normaliseError(raw: unknown, inputCode: unknown, catalogue: Catalogue, context?: Context, disclosure?: Disclosure): Result;
export declare function sanitiseError(request: NormaliseRequest): Result;
export declare function sanitiseError(raw: unknown, inputCode: unknown, catalogue: Catalogue, context?: Context, disclosure?: Disclosure): Result;
export declare function formatStandardError(view: Projection, response: ResponseFacts): FormatResult;

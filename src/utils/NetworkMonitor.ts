import { Page, expect, test } from '@playwright/test';

type ApiResult = {
    method: string;
    endpoint: string;
    status: number;
};

type ApiExpectation = {
    expectedStatus: number | null;
    required: boolean;
};

export class NetworkMonitor {

    private apiResults: ApiResult[] = [];

// Expected successful HTTP status codes.
// Swagger-documented operations use their documented success codes.
// Undocumented operations use explicitly approved HTTP 200 expectations.
// Required operations must be observed during the UI journey.
// Unknown API operations must fail validation.
    private readonly expectedStatusCodes: Record<string, ApiExpectation> = {
        'GET /public/appearance': {
            expectedStatus: 200,
            required: true
        },
        'GET /groups': {
            expectedStatus: 200,
            required: true
        },
        'POST /login': {
            expectedStatus: 200,
            required: true
        },
        'GET /profile': {
            expectedStatus: 200,
            required: true
        },
        'GET /admin/dashboard': {
            expectedStatus: 200,
            required: true
        },
        'GET /instructor/timetable/all': {
            expectedStatus: 200,
            required: true
        },
        'GET /my-testimonials': {
            expectedStatus: 200,
            required: true
        },
        'PUT /profile': {
            expectedStatus: 200,
            required: true
        },
        'POST /profile/image': {
            expectedStatus: 200,
            required: true
        },
        'GET /uploads/profile-images/{filename}': {
            expectedStatus: 200,
            required: true
        }
    };

    constructor(private readonly page: Page) {}

    startMonitoring(): void {

        this.page.on('response', (response) => {

            const url = new URL(response.url());

            // Only monitor Ndosi API responses
            if (!url.pathname.startsWith('/APIDEV/')) {
                return;
            }

            let endpoint = url.pathname.replace('/APIDEV', '');

            // Normalise dynamically generated image filenames
            if (endpoint.startsWith('/uploads/profile-images/')) {
                endpoint = '/uploads/profile-images/{filename}';
            }

            this.apiResults.push({
                method: response.request().method(),
                endpoint,
                status: response.status()
            });
        });
    }

    async validateResponseCodes(): Promise<void> {

        const uniqueResults = new Map<string, number[]>();

        // Group responses by HTTP method and endpoint
        for (const result of this.apiResults) {

            const key = `${result.method} ${result.endpoint}`;

            const statuses = uniqueResults.get(key) ?? [];

            statuses.push(result.status);

            uniqueResults.set(key, statuses);
        }

        const failures: string[] = [];
        const detailedResults: string[] = [];

        let passedRequests = 0;
        let failedRequests = 0;
        let missingEndpoints = 0;
        let unknownEndpoints = 0;

        // Validate every observed API operation
        for (const [endpoint, statuses] of uniqueResults) {

            const expectation = this.expectedStatusCodes[endpoint];

            const expectedStatus = expectation?.expectedStatus ?? null;

            const isUnknown = !expectation;

            if (isUnknown) {
                unknownEndpoints++;
            }

            detailedResults.push(
                '------------------------------------------------',
                `Endpoint: ${endpoint}`,
                `Expected Status: ${expectedStatus ?? 'NOT DEFINED'}`,
                `Total Requests: ${statuses.length}`,
                '------------------------------------------------'
            );

            // Validate every response individually
            statuses.forEach((status, index) => {

                const passed =
                    expectedStatus !== null &&
                    status === expectedStatus;

                if (passed) {
                    passedRequests++;
                } else {

                    failedRequests++;

                    const reason = isUnknown
                        ? 'Unknown API operation'
                        : expectedStatus === null
                            ? 'Expected status not defined'
                            : `Expected ${expectedStatus}, received ${status}`;

                    failures.push(
                        `${endpoint} - Request ${index + 1}: ${reason}`
                    );
                }

                detailedResults.push(
                    `Request ${index + 1}`,
                    `Actual Status: ${status}`,
                    `Result: ${passed ? 'PASS' : 'FAIL'}`,
                    ''
                );
            });

            const endpointPassed =
                expectedStatus !== null &&
                statuses.every(status => status === expectedStatus);

            detailedResults.push(
                `Endpoint Result: ${endpointPassed ? 'PASS' : 'FAIL'}`,
                ''
            );
        }

        // Verify that all required endpoints were called
        for (const [endpoint, expectation] of Object.entries(
            this.expectedStatusCodes
        )) {

            if (!expectation.required) {
                continue;
            }

            if (!uniqueResults.has(endpoint)) {

                missingEndpoints++;

                failures.push(`${endpoint} was not called`);

                detailedResults.push(
                    '------------------------------------------------',
                    `Endpoint: ${endpoint}`,
                    `Expected Status: ${
                        expectation.expectedStatus ?? 'NOT DEFINED'
                    }`,
                    'Total Requests: 0',
                    'Result: FAIL - Required endpoint was not called',
                    ''
                );
            }
        }

        const totalRequests = this.apiResults.length;

        const report: string[] = [
            'NDOSI API RESPONSE CODE VALIDATION',
            '==================================',
            '',
            'EXECUTION SUMMARY',
            '-----------------',
            `Total API Requests: ${totalRequests}`,
            `Unique API Operations: ${uniqueResults.size}`,
            `Passed Requests: ${passedRequests}`,
            `Failed Requests: ${failedRequests}`,
            `Missing Required Operations: ${missingEndpoints}`,
            `Unknown API Operations: ${unknownEndpoints}`,
            `Overall Result: ${failures.length === 0 ? 'PASS' : 'FAIL'}`,
            '',
            'DETAILED API VALIDATION RESULTS',
            '===============================',
            '',
            ...detailedResults
        ];

        // Attach detailed results to the HTML report
        await test.info().attach(
            'Detailed API Response Code Validation',
            {
                body: Buffer.from(report.join('\n')),
                contentType: 'text/plain'
            }
        );

        // Fail test if any validation fails
        expect(
            failures,
            `API validation failed:\n${failures.join('\n')}`
        ).toEqual([]);
    }
}
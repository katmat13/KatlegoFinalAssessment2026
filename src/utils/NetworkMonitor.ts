import { Page, expect, test } from '@playwright/test';

type ApiResult = {
    method: string;
    endpoint: string;
    status: number;
};

export class NetworkMonitor {

    private apiResults: ApiResult[] = [];

    constructor(private readonly page: Page) {}

    startMonitoring(): void {

        this.page.on('response', (response) => {

            const url = new URL(response.url());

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

// Expected successful HTTP status codes from Swagger.
// null means the operation is not documented in Swagger.
const expectedStatusCodes: Record<string, number | null> = {
    'GET /public/appearance': null,
    'GET /groups': 200,
    'POST /login': 200,
    'GET /profile': 200,
    'GET /admin/dashboard': 200,
    'GET /instructor/timetable/all': 200,
    'GET /my-testimonials': 200,
    'PUT /profile': 200,
    'POST /profile/image': 200,
    'GET /uploads/profile-images/{filename}': null
};

const expectedEndpoints = Object.keys(expectedStatusCodes);
    const uniqueResults = new Map<string, number[]>();

    // Group responses by HTTP method and endpoint
    for (const result of this.apiResults) {

        const key = `${result.method} ${result.endpoint}`;

        const statuses = uniqueResults.get(key) ?? [];

        statuses.push(result.status);

        uniqueResults.set(key, statuses);
    }

    const report: string[] = [];

    const failures: string[] = [];

    let totalRequests = 0;
    let passedRequests = 0;
    let failedRequests = 0;

    // Build detailed endpoint results
    const detailedResults: string[] = [];

    for (const endpoint of expectedEndpoints) {

        const statuses = uniqueResults.get(endpoint) ?? [];

        totalRequests += statuses.length;

        detailedResults.push(
            '------------------------------------------------',
            `Endpoint: ${endpoint}`,
            'Expected Status: 200',
            `Total Requests: ${statuses.length}`,
            '------------------------------------------------'
        );

        if (statuses.length === 0) {

            detailedResults.push(
                'Result: FAIL - Endpoint was not called',
                ''
            );

            failures.push(`${endpoint} was not called`);

            continue;
        }

        statuses.forEach((status, index) => {

            const passed = status === 200;

            if (passed) {
                passedRequests++;
            } else {
                failedRequests++;

                failures.push(
                    `${endpoint} - Request ${index + 1}: ` +
                    `Expected 200, received ${status}`
                );
            }

            detailedResults.push(
                `Request ${index + 1}`,
                `Actual Status: ${status}`,
                `Result: ${passed ? 'PASS' : 'FAIL'}`,
                ''
            );
        });

        const endpointPassed = statuses.every(
            status => status === 200
        );

        detailedResults.push(
            `Endpoint Result: ${endpointPassed ? 'PASS' : 'FAIL'}`,
            ''
        );
    }

    // Build report summary
    report.push(
        'NDOSI API RESPONSE CODE VALIDATION',
        '==================================',
        '',
        'EXECUTION SUMMARY',
        '-----------------',
        `Total API Requests: ${totalRequests}`,
        `Unique API Operations: ${expectedEndpoints.length}`,
        `Passed Requests: ${passedRequests}`,
        `Failed Requests: ${failedRequests}`,
        `Overall Result: ${failures.length === 0 ? 'PASS' : 'FAIL'}`,
        '',
        'DETAILED API VALIDATION RESULTS',
        '===============================',
        '',
        ...detailedResults
    );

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

/* BALAJI NEXTGEN ERP
   BNX837 V2 - Fast Transaction Connector
   Staging protected
*/

(function (W) {

    "use strict";

    if (W.BNX837) return;

    const API =
        "https://balaji-nextgen-api.balajisoftware2013.workers.dev";

    let token = "";
    let generation = 0;
    let writesEnabled = false;

    const pendingReads = new Map();

    const READ_ACTIONS = new Set([
        "GET_TABLE_FLOOR",
        "GET_PENDING_KOT"
    ]);

    const WRITE_ACTIONS = new Set([
        "SAVE_ORDER",
        "SAVE_BILL",
        "SAVE_PAYMENT",
        "RECEIVE_DUE"
    ]);

    function setToken(value) {

        token = String(value || "")
            .replace(/^Bearer\s+/i, "")
            .trim();

        generation++;
        pendingReads.clear();
        writesEnabled = false;
    }

    function logout() {

        setToken("");
    }

    function requestId() {

        return "BNX837-" + crypto.randomUUID();
    }

    function fail(code, message, id, unknown) {

        const error = new Error(message);

        error.code = code;
        error.requestId = id || null;
        error.outcomeUnknown = !!unknown;

        return error;
    }

    async function send(
        action,
        clientId,
        locationId,
        payload,
        id
    ) {

        if (!token) {
            throw fail(
                "AUTH_REQUIRED",
                "SQL authentication required"
            );
        }

        if (!clientId || !locationId) {
            throw fail(
                "INVALID_CONTEXT",
                "Client and location required"
            );
        }

        const isWrite = WRITE_ACTIONS.has(action);

        if (isWrite && !writesEnabled) {
            throw fail(
                "STAGING_WRITE_DISABLED",
                "SQL transaction writes are disabled"
            );
        }

        const session = generation;

        const controller = new AbortController();

        const timer = setTimeout(
            () => controller.abort(),
            20000
        );

        const started = performance.now();

        try {

            const response = await fetch(
                API + "/api",
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json",

                        "Authorization":
                            "Bearer " + token
                    },

                    body: JSON.stringify({
                        action,
                        clientId,
                        locationId,
                        requestId: id || null,
                        payload: payload || {}
                    }),

                    cache: "no-store",

                    signal: controller.signal
                }
            );

            let result;

            try {

                result = await response.json();

            } catch (_) {

                throw fail(
                    "INVALID_RESPONSE",
                    "Invalid API response",
                    id,
                    isWrite
                );
            }

            if (session !== generation) {

                throw fail(
                    "SESSION_CHANGED",
                    "Session changed during request",
                    id,
                    isWrite
                );
            }

            if (!response.ok ||
                result.success !== true) {

                throw fail(
                    result.code || "API_ERROR",

                    result.message ||
                    result.error ||
                    "Transaction request failed",

                    id,

                    isWrite &&
                    response.status >= 500
                );
            }

            if (
                result.clientId !== clientId ||
                result.locationId !== locationId ||
                result.action !== action ||
                (isWrite &&
                 result.requestId !== id) ||
                !result.data ||
                typeof result.data !== "object"
            ) {

                throw fail(
                    "RESPONSE_MISMATCH",
                    "API response verification failed",
                    id,
                    isWrite
                );
            }

            return {
                ...result,

                requestId: id || null,

                elapsedMs: Math.round(
                    performance.now() - started
                )
            };

        } catch (error) {

            if (error.code) throw error;

            throw fail(
                "NETWORK_UNCONFIRMED",

                "Server response not confirmed. " +
                "Do not create a duplicate transaction.",

                id,

                isWrite
            );

        } finally {

            clearTimeout(timer);
        }
    }

    function read(
        action,
        clientId,
        locationId,
        payload = {}
    ) {

        if (!READ_ACTIONS.has(action)) {

            return Promise.reject(
                fail(
                    "INVALID_ACTION",
                    "Unsupported read action"
                )
            );
        }

        const key = JSON.stringify([
            generation,
            action,
            clientId,
            locationId,
            payload
        ]);

        if (pendingReads.has(key)) {

            return pendingReads.get(key);
        }

        const task = send(
            action,
            clientId,
            locationId,
            payload,
            null
        ).finally(() => {

            pendingReads.delete(key);
        });

        pendingReads.set(key, task);

        return task;
    }

    function write(
        action,
        clientId,
        locationId,
        payload,
        id
    ) {

        if (!WRITE_ACTIONS.has(action)) {

            return Promise.reject(
                fail(
                    "INVALID_ACTION",
                    "Unsupported write action"
                )
            );
        }

        if (
            typeof id !== "string" ||
            !/^[A-Za-z0-9_-]{16,100}$/.test(id)
        ) {

            return Promise.reject(
                fail(
                    "REQUEST_ID_REQUIRED",
                    "A stable request ID is required"
                )
            );
        }

        return send(
            action,
            clientId,
            locationId,
            payload,
            id
        );
    }

    async function health() {

        const response = await fetch(
            API + "/api/v1/sql-health",
            {
                cache: "no-store",
                signal: AbortSignal.timeout(15000)
            }
        );

        if (!response.ok) {

            throw new Error(
                "SQL health check failed"
            );
        }

        return response.json();
    }

    W.BNX837 = Object.freeze({

        version: "BNX837_V2",

        setToken,
        logout,
        requestId,
        health,
        read,
        write,

        status() {

            return {
                version: "BNX837_V2",
                authenticated: !!token,
                writesEnabled,
                api: API
            };
        },

        tables(client, location, myOnly = false) {

            return read(
                "GET_TABLE_FLOOR",
                client,
                location,
                {
                    my_tables: myOnly
                }
            );
        },

        pendingKots(client, location, station = null) {

            return read(
                "GET_PENDING_KOT",
                client,
                location,
                {
                    station
                }
            );
        },

        saveOrder(client, location, payload, id) {

            return write(
                "SAVE_ORDER",
                client,
                location,
                payload,
                id
            );
        },

        saveBill(client, location, payload, id) {

            return write(
                "SAVE_BILL",
                client,
                location,
                payload,
                id
            );
        },

        savePayment(client, location, payload, id) {

            return write(
                "SAVE_PAYMENT",
                client,
                location,
                payload,
                id
            );
        },

        receiveDue(client, location, payload, id) {

            return write(
                "RECEIVE_DUE",
                client,
                location,
                payload,
                id
            );
        }

    });

    console.info(
        "[BNX837] Fast SQL connector loaded.",
        "Production writes disabled."
    );

})(window);


/* BALAJI NEXTGEN ERP
   BNX839 V2 - Shared SQL Session Bridge
   Protected read-only integration
*/

(function (W) {

    "use strict";

    if (W.BNX839) return;

    const VERSION = "BNX839_V2";

    function api() {

        const connector = W.BNX825;

        if (!connector ||
            typeof connector.read !== "function") {

            throw new Error(
                "Existing SQL connector not loaded"
            );
        }

        return connector;
    }

    function connected() {

        return !!W.BNX825?.connected?.();
    }

    function context() {

        if (!W.ERP?.getSession?.()) {

            throw new Error("ERP login required");
        }

        const client = W.ERP.getClient();

        if (!client) {

            throw new Error("Client not selected");
        }

        return {
            client: String(client),
            location: "LOC00001"
        };
    }

    async function read(action, payload = {}) {

        if (!connected()) {

            throw new Error(
                "Connect SQL using existing login button"
            );
        }

        if (![
            "GET_TABLE_FLOOR",
            "GET_PENDING_KOT"
        ].includes(action)) {

            throw new Error("Unsupported action");
        }

        const ctx = context();

        const start = performance.now();

        const result = await api().read(
            action,
            ctx.client,
            ctx.location,
            payload
        );

        if (
            !W.ERP?.getSession?.() ||
            String(W.ERP.getClient()) !== ctx.client
        ) {

            throw new Error(
                "ERP session or client changed"
            );
        }

        if (
            result.success !== true ||
            result.clientId !== ctx.client ||
            result.locationId !== ctx.location ||
            result.action !== action
        ) {

            throw new Error(
                "SQL response verification failed"
            );
        }

        return {
            ...result,
            elapsedMs: Math.round(
                performance.now() - start
            )
        };
    }

    function logout() {

        W.BNX825?.logout?.();
        W.BNX837?.logout?.();
    }

    W.BNX839 = Object.freeze({

        version: VERSION,

        connected,

        logout,

        status() {

            return {

                version: VERSION,

                erpSession:
                    !!W.ERP?.getSession?.(),

                sqlConnected:
                    connected(),

                transactionWrites: false,

                client:
                    W.ERP?.getClient?.() || null,

                location: "LOC00001"

            };
        },

        tables(myOnly = false) {

            return read(
                "GET_TABLE_FLOOR",
                { my_tables: myOnly }
            );
        },

        pendingKots(station = null) {

            return read(
                "GET_PENDING_KOT",
                { station }
            );
        },

        async test() {

            const results =
                await Promise.allSettled([
                    this.tables(),
                    this.pendingKots()
                ]);

            console.table(
                results.map((r, i) => ({

                    action: [
                        "GET_TABLE_FLOOR",
                        "GET_PENDING_KOT"
                    ][i],

                    status: r.status,

                    timeMs:
                        r.value?.elapsedMs || null,

                    error:
                        r.reason?.message || null

                }))
            );

            return results;
        }

    });

    console.info(
        "[BNX839] Shared SQL session ready."
    );

})(window);

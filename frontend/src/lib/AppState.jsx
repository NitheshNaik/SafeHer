import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { DEFAULT_MESSAGE, parseSafety } from "../../../shared/sos.js";
import { api } from "./api.js";
import { mergeSafety } from "./merge.js";
import { load, save } from "./storage.js";

const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

const EMPTY = { contacts: [], message: DEFAULT_MESSAGE };
const readLocal = () => parseSafety(load("safety")).value ?? EMPTY;

/**
 * Holds the session, emergency contacts and toasts. Contacts always live on the device so SOS
 * works offline and without an account. When someone is signed in they are also saved to it.
 */
export function AppProvider({ children }) {
  const [features, setFeatures] = useState(null);
  const [user, setUser] = useState(undefined); // undefined while loading, null when signed out
  const [safety, setSafety] = useState(readLocal);
  const [sosOpen, setSosOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const userRef = useRef(null);
  const queue = useRef(Promise.resolve());

  const notify = useCallback((text, tone = "ok") => setToast({ text, tone, id: Date.now() }), []);

  const store = useCallback((next, unsynced) => {
    setSafety(next);
    save("unsynced", unsynced || undefined);
    return save("safety", next);
  }, []);

  const changeUser = useCallback((next) => {
    userRef.current = next;
    setUser(next);
  }, []);

  // Saves run one after another, so an older edit can't overwrite a newer one.
  const push = useCallback(
    (next) => {
      const run = async () => {
        if (!userRef.current) return;
        try {
          await api("/safety", { method: "PUT", body: next });
          save("unsynced", undefined);
        } catch (error) {
          if (error.status === 401) changeUser(null);
          notify("Saved on this device, but not to your account yet.", "warn");
        }
      };
      queue.current = queue.current.then(run);
      return queue.current;
    },
    [changeUser, notify],
  );

  const saveSafety = useCallback(
    (next) => {
      const stored = store(next, Boolean(userRef.current));
      if (!stored && !userRef.current) notify("This browser is blocking storage, so this won't be remembered.", "warn");
      push(next);
    },
    [store, push, notify],
  );

  useEffect(() => {
    let active = true;
    api("/health", { timeout: 60000 })
      .then((data) => active && setFeatures(data.features))
      .catch(() => active && setFeatures({}));
    api("/auth/me", { timeout: 60000 })
      .then((data) => {
        if (!active) return;
        changeUser(data.user);
        if (!data.user) return;
        // Edits that never reached the account win. Otherwise the account is the latest copy.
        if (load("unsynced", false)) push(readLocal());
        else store(data.safety, false);
      })
      .catch(() => active && changeUser(null));
    return () => {
      active = false;
    };
  }, [changeUser, push, store]);

  const signIn = useCallback(
    (data) => {
      changeUser(data.user);
      const merged = mergeSafety(readLocal(), data.safety);
      store(merged, true);
      push(merged);
    },
    [changeUser, store, push],
  );

  const signOut = useCallback(async () => {
    await queue.current;
    await api("/auth/logout", { method: "POST" });
    changeUser(null);
    store(EMPTY, false);
    save("safety", undefined);
  }, [changeUser, store]);

  const value = useMemo(
    () => ({
      features, user, safety, saveSafety, signIn, signOut, notify, toast, setToast, sosOpen, setSosOpen,
    }),
    [features, user, safety, saveSafety, signIn, signOut, notify, toast, sosOpen],
  );
  return <AppContext value={value}>{children}</AppContext>;
}

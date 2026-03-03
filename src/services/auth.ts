import { supabase } from '@/lib/supabase';

// rule-06-clean-architecture: Auth logic resides in a service.
export const authService = {
    async signInWithEmail(email: string, password: string) {
        // In a real app, this would call an API route to handle session via Iron Session
        // but for the initial setup, we provide the structure.
        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password,
        });
        return { data, error };
    },

    async signOut() {
        await supabase.auth.signOut();
    }
};

import { supabase } from "@/integrations/supabase/client";
import { connectMail } from "./mail-connect";
export async function connectGmail() {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user?.email) throw new Error("Please sign in first.");
  return connectMail("google_mail", data.user.email);
}

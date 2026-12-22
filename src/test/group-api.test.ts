import { afterEach, describe, expect, it, vi } from "vitest";
import {groupApi} from "@/lib/group-api.server";
const root="https://mathspace.lt/api/mathspace/";
const configure=()=>{ for(const [k,v] of Object.entries({DATABASE_URL:"mysql://demo:demo@localhost/test",MS_ADMIN_EMAIL:"owner@example.invalid",MS_ADMIN_PASSWORD:"synthetic-test-password-only",MS_SITE_ORIGIN:"https://mathspace.lt",MS_PRIVACY_READY:"true"}))vi.stubEnv(k,v);};
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();});
describe("Group API access controls",()=>{
 it("returns 503 instead of inventing availability when not configured",async()=>{vi.stubEnv("DATABASE_URL","");expect((await groupApi(new Request(root+"groups")))?.status).toBe(503);});
 it("rejects unauthorized admin requests",async()=>{configure();expect((await groupApi(new Request(root+"admin-data")))?.status).toBe(401);});
 it("rejects cross-origin mutations",async()=>{configure();expect((await groupApi(new Request(root+"register",{method:"POST",headers:{origin:"https://bad.invalid","content-type":"application/json"},body:"{}"})))?.status).toBe(403);});
 it("rejects public submission before privacy review",async()=>{configure();vi.stubEnv("MS_PRIVACY_READY","false");expect((await groupApi(new Request(root+"register",{method:"POST",headers:{origin:"https://mathspace.lt","content-type":"application/json"},body:"{}"})))?.status).toBe(503);});
 it("rejects a malformed session",async()=>{configure();expect((await groupApi(new Request(root+"admin-data",{headers:{cookie:"ms_session=token"}})))?.status).toBe(401);});
});

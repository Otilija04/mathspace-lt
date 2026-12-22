import {describe,it,expect} from "vitest";
import {scheduleConflict,passwordMatches} from "@/lib/group-db.server";
const g={first_date:"2027-01-04",last_date:"2027-05-01",starts:"12:00",ends:"13:00"};
describe("weekly schedule and password",()=>{
 it("blocks overlapping weekly sessions",()=>expect(scheduleConflict(g,{...g,first_date:"2027-01-18",starts:"12:30"})).toBe(true));
 it("allows adjacent sessions",()=>expect(scheduleConflict(g,{...g,starts:"13:00",ends:"14:00"})).toBe(false));
 it("allows different weekdays",()=>expect(scheduleConflict(g,{...g,first_date:"2027-01-05"})).toBe(false));
 it("allows separate date ranges",()=>expect(scheduleConflict(g,{...g,first_date:"2027-05-03",last_date:"2027-06-01"})).toBe(false));
 it("compares exact password",()=>{expect(passwordMatches("abc","abc")).toBe(true);expect(passwordMatches("abc","abd")).toBe(false);});
});

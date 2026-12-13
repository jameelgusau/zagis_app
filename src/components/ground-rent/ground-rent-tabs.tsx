"use client";

import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { RateTable } from "./rates/rate-table";
import { AnnualVerification } from "./verification/annual-verification";
import { RentHistory } from "./rate-history/rent-history";


export function GroundRentTabs() {
  return (
    <Tabs defaultValue="rates" className="space-y-6">
      <TabsList>
        <TabsTrigger value="rates">
          Rates Management
        </TabsTrigger>

        <TabsTrigger value="verification">
          Annual Verification
        </TabsTrigger>

        <TabsTrigger value="history">
          Rent History
        </TabsTrigger>
      </TabsList>

      <TabsContent value="rates">
        <RateTable />
      </TabsContent>

      <TabsContent value="verification">
        <AnnualVerification />
      </TabsContent>

      <TabsContent value="history">
        <RentHistory />
      </TabsContent>
    </Tabs>
  );
}
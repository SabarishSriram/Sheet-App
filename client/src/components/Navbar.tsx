import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

function Navbar() {
  return (
    <div className="h-16 flex justify-between items-center p-8 shadow-xl rounded-b-xl bg-emerald-500">
      <div className="text-white text-2xl font-bold">📊 Sheets</div>
      <div>
        <Tabs defaultValue="account">
          <TabsList>
            <TabsTrigger value="account">Research Paper</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
    </div>
  );
}

export default Navbar;

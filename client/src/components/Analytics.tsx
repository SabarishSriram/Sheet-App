import { useState, useMemo, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog";
import { BarChart3, X } from "lucide-react";

type RowData = Record<string, string> & { __rowNumber?: number };

interface AnalyticsProps {
  data: RowData[];
  headers: string[];
}

export function Analytics({ data, headers }: AnalyticsProps) {
  const [open, setOpen] = useState(false);

  // Debug: Log all available columns
  useEffect(() => {
    if (open && headers.length > 0) {
      console.log('📊 Analytics Debug - All Headers:', headers);
      console.log('📊 Analytics Debug - Sample Row:', data[0]);
      console.log('📊 Analytics Debug - Total Rows:', data.length);
      
      // Log all column names with sample values
      if (data[0]) {
        console.log('📊 Column Analysis:');
        headers.forEach(h => {
          const sampleValues = data.slice(0, 5).map(row => row[h]).filter(Boolean);
          console.log(`  - "${h}": [${sampleValues.join(', ')}]`);
        });
      }
    }
  }, [open, headers, data]);

  // Find the column that contains publication type (j/c/b/bc)
  const typeColumn = useMemo(() => {
    if (headers.length === 0) return undefined;
    
    console.log('🔍 Searching for type column in headers:', headers);
    
    // First, try exact common column names
    const exactMatches = headers.filter(h => {
      const lower = h.toLowerCase().replace(/[_\s]/g, '');
      return lower === 'jcbbc' || 
             lower === 'j_c_b_bc' ||
             lower === 'type' || 
             lower === 'publicationtype' ||
             lower === 'pubtype' ||
             lower === 'category';
    });
    
    if (exactMatches.length > 0) {
      console.log('✅ Found type column (exact match):', exactMatches[0]);
      return exactMatches[0];
    }

    // Check actual data values - look for j/c/b/bc pattern
    const dataBasedColumn = headers.find(h => {
      // Skip date-related columns
      if (h.toLowerCase().includes('date') || h.toLowerCase().includes('year')) {
        return false;
      }
      
      const uniqueVals = new Set(
        data.slice(0, Math.min(20, data.length))
          .map(row => row[h]?.toString().toLowerCase()?.trim())
          .filter(Boolean)
      );
      
      const values = Array.from(uniqueVals);
      const hasJCB = values.some(v => 
        v === 'j' || v === 'c' || v === 'b' || v === 'bc' ||
        v === 'journal' || v === 'conference' || v === 'book' || v === 'book conference'
      );
      
      if (hasJCB) {
        console.log(`✅ Found type column by data analysis: "${h}", sample values:`, values.slice(0, 10));
        return true;
      }
      return false;
    });
    
    if (dataBasedColumn) {
      return dataBasedColumn;
    }

    console.log('❌ No type column found. Please check column names.');
    return undefined;
  }, [headers, data]);

  // Find the column that contains quartile (q1/q2/q3)
  const quartileColumn = useMemo(() => {
    if (headers.length === 0) return undefined;
    
    console.log('🔍 Searching for quartile column in headers:', headers);
    
    // First, try exact common column names
    const exactMatches = headers.filter(h => {
      const lower = h.toLowerCase().replace(/[_\s]/g, '');
      return lower === 'quartile' || 
             lower === 'q' || 
             lower === 'quality' ||
             lower === 'rank' ||
             lower === 'sjr' ||
             lower === 'scimago';
    });
    
    if (exactMatches.length > 0) {
      console.log('✅ Found quartile column (exact match):', exactMatches[0]);
      return exactMatches[0];
    }

    // Check actual data values - look for q1/q2/q3 pattern
    const dataBasedColumn = headers.find(h => {
      // Skip unrelated columns
      if (h.toLowerCase().includes('date') || 
          h.toLowerCase().includes('year') ||
          h.toLowerCase().includes('title') ||
          h.toLowerCase().includes('author')) {
        return false;
      }
      
      const uniqueVals = new Set(
        data.slice(0, Math.min(20, data.length))
          .map(row => row[h]?.toString().toLowerCase()?.trim())
          .filter(Boolean)
      );
      
      const values = Array.from(uniqueVals);
      const hasQuartile = values.some(v => 
        v === 'q1' || v === 'q2' || v === 'q3' || v === 'q4' ||
        v.startsWith('q1') || v.startsWith('q2') || v.startsWith('q3')
      );
      
      if (hasQuartile) {
        console.log(`✅ Found quartile column by data analysis: "${h}", sample values:`, values.slice(0, 10));
        return true;
      }
      return false;
    });
    
    if (dataBasedColumn) {
      return dataBasedColumn;
    }

    console.log('❌ No quartile column found. Please check column names.');
    return undefined;
  }, [headers, data]);

  // Calculate publication type counts
  const typeCounts = useMemo(() => {
    const counts = {
      journal: 0,
      conference: 0,
      book: 0,
      book_conference: 0,
      other: 0
    };

    if (!typeColumn) return counts;

    data.forEach(row => {
      const type = row[typeColumn]?.toLowerCase().trim();
      if (type === 'j' || type === 'journal') {
        counts.journal++;
      } else if (type === 'c' || type === 'conference') {
        counts.conference++;
      } else if (type === 'b' || type === 'book') {
        counts.book++;
      } else if (type === 'bc' || type === 'book conference') {
        counts.book_conference++;
      } else if (type) {
        counts.other++;
      }
    });

    return counts;
  }, [data, typeColumn]);

  // Calculate quartile counts
  const quartileCounts = useMemo(() => {
    const counts = {
      q1: 0,
      q2: 0,
      q3: 0,
      unranked: 0
    };

    if (!quartileColumn) return counts;

    data.forEach(row => {
      const quartile = row[quartileColumn]?.toLowerCase().trim();
      if (quartile === 'q1') {
        counts.q1++;
      } else if (quartile === 'q2') {
        counts.q2++;
      } else if (quartile === 'q3') {
        counts.q3++;
      } else if (quartile) {
        counts.unranked++;
      }
    });

    return counts;
  }, [data, quartileColumn]);

  const totalRecords = data.length;
  const totalTypes = typeCounts.journal + typeCounts.conference + typeCounts.book + typeCounts.book_conference;
  const totalQuartiles = quartileCounts.q1 + quartileCounts.q2 + quartileCounts.q3;

  return (
    <>
      <Button
        onClick={() => setOpen(true)}
        className="bg-purple-600 text-white hover:bg-purple-700 transition-colors"
      >
        <BarChart3 className="mr-2 h-4 w-4" />
        Analytics
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-auto">
          <DialogHeader className="flex items-start justify-between pb-4 border-b border-gray-200">
            <div>
              <DialogTitle className="text-2xl font-bold text-gray-900">
                📊 Publication Analytics
              </DialogTitle>
              <p className="text-sm text-gray-600 mt-2">
                Statistical overview of your research publications
              </p>
            </div>
            <DialogClose asChild>
              <button
                type="button"
                className="inline-flex items-center justify-center rounded-md p-2 text-sm text-muted-foreground hover:bg-gray-100 transition-colors"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </DialogClose>
          </DialogHeader>

          <div className="mt-6 space-y-8">
            {/* Summary Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-4 border border-blue-200">
                <div className="text-sm font-medium text-blue-600">Total Records</div>
                <div className="text-3xl font-bold text-blue-900 mt-1">{totalRecords}</div>
              </div>
              <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-4 border border-green-200">
                <div className="text-sm font-medium text-green-600">Categorized Types</div>
                <div className="text-3xl font-bold text-green-900 mt-1">{totalTypes}</div>
              </div>
              <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-4 border border-purple-200">
                <div className="text-sm font-medium text-purple-600">With Quartile</div>
                <div className="text-3xl font-bold text-purple-900 mt-1">{totalQuartiles}</div>
              </div>
            </div>

            {/* Publication Types */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                📚 Publication Types
                {typeColumn && (
                  <span className="text-xs font-normal text-gray-500 bg-gray-100 px-2 py-1 rounded">
                    Column: {typeColumn}
                  </span>
                )}
              </h3>
              
              {!typeColumn ? (
                <div className="text-sm text-amber-600 bg-amber-50 border border-amber-200 rounded-lg p-4">
                  ⚠️ No publication type column detected. Looking for columns containing "type", "j/c/b/bc", etc.
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Journal */}
                  <div className="flex items-center gap-4">
                    <div className="w-32 text-sm font-medium text-gray-700">📰 Journal (J)</div>
                    <div className="flex-1 bg-gray-100 rounded-full h-8 relative overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-blue-500 to-blue-600 h-full flex items-center justify-end pr-3 text-white text-sm font-semibold transition-all duration-500"
                        style={{ width: `${totalTypes > 0 ? (typeCounts.journal / totalTypes) * 100 : 0}%`, minWidth: typeCounts.journal > 0 ? '60px' : '0' }}
                      >
                        {typeCounts.journal > 0 && typeCounts.journal}
                      </div>
                    </div>
                    <div className="w-24 text-right">
                      <span className="text-lg font-bold text-gray-800">{typeCounts.journal}</span>
                      <span className="text-xs text-gray-500 ml-1">
                        ({totalTypes > 0 ? ((typeCounts.journal / totalTypes) * 100).toFixed(1) : 0}%)
                      </span>
                    </div>
                  </div>

                  {/* Conference */}
                  <div className="flex items-center gap-4">
                    <div className="w-32 text-sm font-medium text-gray-700">🎤 Conference (C)</div>
                    <div className="flex-1 bg-gray-100 rounded-full h-8 relative overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-green-500 to-green-600 h-full flex items-center justify-end pr-3 text-white text-sm font-semibold transition-all duration-500"
                        style={{ width: `${totalTypes > 0 ? (typeCounts.conference / totalTypes) * 100 : 0}%`, minWidth: typeCounts.conference > 0 ? '60px' : '0' }}
                      >
                        {typeCounts.conference > 0 && typeCounts.conference}
                      </div>
                    </div>
                    <div className="w-24 text-right">
                      <span className="text-lg font-bold text-gray-800">{typeCounts.conference}</span>
                      <span className="text-xs text-gray-500 ml-1">
                        ({totalTypes > 0 ? ((typeCounts.conference / totalTypes) * 100).toFixed(1) : 0}%)
                      </span>
                    </div>
                  </div>

                  {/* Book */}
                  <div className="flex items-center gap-4">
                    <div className="w-32 text-sm font-medium text-gray-700">📖 Book (B)</div>
                    <div className="flex-1 bg-gray-100 rounded-full h-8 relative overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-purple-500 to-purple-600 h-full flex items-center justify-end pr-3 text-white text-sm font-semibold transition-all duration-500"
                        style={{ width: `${totalTypes > 0 ? (typeCounts.book / totalTypes) * 100 : 0}%`, minWidth: typeCounts.book > 0 ? '60px' : '0' }}
                      >
                        {typeCounts.book > 0 && typeCounts.book}
                      </div>
                    </div>
                    <div className="w-24 text-right">
                      <span className="text-lg font-bold text-gray-800">{typeCounts.book}</span>
                      <span className="text-xs text-gray-500 ml-1">
                        ({totalTypes > 0 ? ((typeCounts.book / totalTypes) * 100).toFixed(1) : 0}%)
                      </span>
                    </div>
                  </div>

                  {/* Book Conference */}
                  <div className="flex items-center gap-4">
                    <div className="w-32 text-sm font-medium text-gray-700">📚 Book Conf (BC)</div>
                    <div className="flex-1 bg-gray-100 rounded-full h-8 relative overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-orange-500 to-orange-600 h-full flex items-center justify-end pr-3 text-white text-sm font-semibold transition-all duration-500"
                        style={{ width: `${totalTypes > 0 ? (typeCounts.book_conference / totalTypes) * 100 : 0}%`, minWidth: typeCounts.book_conference > 0 ? '60px' : '0' }}
                      >
                        {typeCounts.book_conference > 0 && typeCounts.book_conference}
                      </div>
                    </div>
                    <div className="w-24 text-right">
                      <span className="text-lg font-bold text-gray-800">{typeCounts.book_conference}</span>
                      <span className="text-xs text-gray-500 ml-1">
                        ({totalTypes > 0 ? ((typeCounts.book_conference / totalTypes) * 100).toFixed(1) : 0}%)
                      </span>
                    </div>
                  </div>

                  {typeCounts.other > 0 && (
                    <div className="flex items-center gap-4">
                      <div className="w-32 text-sm font-medium text-gray-700">❓ Other</div>
                      <div className="flex-1 bg-gray-100 rounded-full h-8 relative overflow-hidden">
                        <div
                          className="bg-gradient-to-r from-gray-400 to-gray-500 h-full flex items-center justify-end pr-3 text-white text-sm font-semibold transition-all duration-500"
                          style={{ width: `${totalTypes > 0 ? (typeCounts.other / totalTypes) * 100 : 0}%` }}
                        >
                          {typeCounts.other > 0 && `${typeCounts.other}`}
                        </div>
                      </div>
                      <div className="w-20 text-right text-sm text-gray-600">
                        {totalTypes > 0 ? ((typeCounts.other / totalTypes) * 100).toFixed(1) : 0}%
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Quartile Distribution */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                🏆 Quartile Distribution
                {quartileColumn && (
                  <span className="text-xs font-normal text-gray-500 bg-gray-100 px-2 py-1 rounded">
                    Column: {quartileColumn}
                  </span>
                )}
              </h3>

              {!quartileColumn ? (
                <div className="text-sm text-amber-600 bg-amber-50 border border-amber-200 rounded-lg p-4">
                  ⚠️ No quartile column detected. Looking for columns containing "quartile", "q1", "quality", etc.
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Q1 */}
                  <div className="flex items-center gap-4">
                    <div className="w-32 text-sm font-medium text-gray-700">🥇 Q1 (Top)</div>
                    <div className="flex-1 bg-gray-100 rounded-full h-8 relative overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-yellow-500 to-yellow-600 h-full flex items-center justify-end pr-3 text-white text-sm font-semibold transition-all duration-500"
                        style={{ width: `${totalRecords > 0 ? (quartileCounts.q1 / totalRecords) * 100 : 0}%`, minWidth: quartileCounts.q1 > 0 ? '60px' : '0' }}
                      >
                        {quartileCounts.q1 > 0 && quartileCounts.q1}
                      </div>
                    </div>
                    <div className="w-24 text-right">
                      <span className="text-lg font-bold text-gray-800">{quartileCounts.q1}</span>
                      <span className="text-xs text-gray-500 ml-1">
                        ({totalRecords > 0 ? ((quartileCounts.q1 / totalRecords) * 100).toFixed(1) : 0}%)
                      </span>
                    </div>
                  </div>

                  {/* Q2 */}
                  <div className="flex items-center gap-4">
                    <div className="w-32 text-sm font-medium text-gray-700">🥈 Q2 (High)</div>
                    <div className="flex-1 bg-gray-100 rounded-full h-8 relative overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-cyan-500 to-cyan-600 h-full flex items-center justify-end pr-3 text-white text-sm font-semibold transition-all duration-500"
                        style={{ width: `${totalRecords > 0 ? (quartileCounts.q2 / totalRecords) * 100 : 0}%`, minWidth: quartileCounts.q2 > 0 ? '60px' : '0' }}
                      >
                        {quartileCounts.q2 > 0 && quartileCounts.q2}
                      </div>
                    </div>
                    <div className="w-24 text-right">
                      <span className="text-lg font-bold text-gray-800">{quartileCounts.q2}</span>
                      <span className="text-xs text-gray-500 ml-1">
                        ({totalRecords > 0 ? ((quartileCounts.q2 / totalRecords) * 100).toFixed(1) : 0}%)
                      </span>
                    </div>
                  </div>

                  {/* Q3 */}
                  <div className="flex items-center gap-4">
                    <div className="w-32 text-sm font-medium text-gray-700">🥉 Q3 (Good)</div>
                    <div className="flex-1 bg-gray-100 rounded-full h-8 relative overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-teal-500 to-teal-600 h-full flex items-center justify-end pr-3 text-white text-sm font-semibold transition-all duration-500"
                        style={{ width: `${totalRecords > 0 ? (quartileCounts.q3 / totalRecords) * 100 : 0}%`, minWidth: quartileCounts.q3 > 0 ? '60px' : '0' }}
                      >
                        {quartileCounts.q3 > 0 && quartileCounts.q3}
                      </div>
                    </div>
                    <div className="w-24 text-right">
                      <span className="text-lg font-bold text-gray-800">{quartileCounts.q3}</span>
                      <span className="text-xs text-gray-500 ml-1">
                        ({totalRecords > 0 ? ((quartileCounts.q3 / totalRecords) * 100).toFixed(1) : 0}%)
                      </span>
                    </div>
                  </div>

                  {quartileCounts.unranked > 0 && (
                    <div className="flex items-center gap-4">
                      <div className="w-32 text-sm font-medium text-gray-700">⚪ Unranked</div>
                      <div className="flex-1 bg-gray-100 rounded-full h-8 relative overflow-hidden">
                        <div
                          className="bg-gradient-to-r from-gray-400 to-gray-500 h-full flex items-center justify-end pr-3 text-white text-sm font-semibold transition-all duration-500"
                          style={{ width: `${totalRecords > 0 ? (quartileCounts.unranked / totalRecords) * 100 : 0}%` }}
                        >
                          {quartileCounts.unranked > 0 && `${quartileCounts.unranked}`}
                        </div>
                      </div>
                      <div className="w-20 text-right text-sm text-gray-600">
                        {totalRecords > 0 ? ((quartileCounts.unranked / totalRecords) * 100).toFixed(1) : 0}%
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Summary Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-blue-50 rounded-lg p-4 border border-blue-200 text-center">
                <div className="text-2xl font-bold text-blue-900">{typeCounts.journal}</div>
                <div className="text-xs text-blue-600 mt-1">Journals</div>
              </div>
              <div className="bg-green-50 rounded-lg p-4 border border-green-200 text-center">
                <div className="text-2xl font-bold text-green-900">{typeCounts.conference}</div>
                <div className="text-xs text-green-600 mt-1">Conferences</div>
              </div>
              <div className="bg-yellow-50 rounded-lg p-4 border border-yellow-200 text-center">
                <div className="text-2xl font-bold text-yellow-900">{quartileCounts.q1}</div>
                <div className="text-xs text-yellow-600 mt-1">Q1 Publications</div>
              </div>
              <div className="bg-purple-50 rounded-lg p-4 border border-purple-200 text-center">
                <div className="text-2xl font-bold text-purple-900">{typeCounts.book + typeCounts.book_conference}</div>
                <div className="text-xs text-purple-600 mt-1">Books Total</div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

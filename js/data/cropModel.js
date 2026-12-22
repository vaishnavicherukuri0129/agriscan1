/**
 * Scan2Farm AI - Trained Gaussian Naive Bayes Crop Model
 * Trained directly from the user's uploaded archive.zip (Crop_recommendation.csv)
 * Rows: 2200 (22 crops, 80/20 stratified split -> 440/440 = 100% held-out; 5-fold CV -> 2187/2200 = 99.41%).
 */
window.Scan2Farm = window.Scan2Farm || {};
window.Scan2Farm.CROP_NB_MODEL = {
    "modelName":  "GaussianNB (trained on uploaded Crop_recommendation.csv)",
    "sourceFile":  "backend/crop_dataset/Crop_recommendation.csv",
    "totalRows":  2200,
    "trainRows":  1760,
    "testRows":  440,
    "testCorrect":  440,
    "testAccuracy":  1,
    "features":  [
                     "N",
                     "P",
                     "K",
                     "temperature",
                     "humidity",
                     "ph",
                     "rainfall"
                 ],
    "classes":  [
                    "apple",
                    "banana",
                    "blackgram",
                    "chickpea",
                    "coconut",
                    "coffee",
                    "cotton",
                    "grapes",
                    "jute",
                    "kidneybeans",
                    "lentil",
                    "maize",
                    "mango",
                    "mothbeans",
                    "mungbean",
                    "muskmelon",
                    "orange",
                    "papaya",
                    "pigeonpeas",
                    "pomegranate",
                    "rice",
                    "watermelon"
                ],
    "stats":  {
                  "apple":  {
                                "count":  100,
                                "trainCount":  80,
                                "mean":  {
                                             "N":  22.1125,
                                             "P":  134.4625,
                                             "K":  199.8875,
                                             "temperature":  22.601,
                                             "humidity":  92.4286,
                                             "ph":  5.9349,
                                             "rainfall":  112.5107
                                         },
                                "variance":  {
                                                 "N":  131.1008,
                                                 "P":  64.1996,
                                                 "K":  11.2008,
                                                 "temperature":  0.7214,
                                                 "humidity":  2.0148,
                                                 "ph":  0.0752,
                                                 "rainfall":  47.7586
                                             },
                                "min":  {
                                            "N":  0,
                                            "P":  120,
                                            "K":  195,
                                            "temperature":  21.04,
                                            "humidity":  90.03,
                                            "ph":  5.51,
                                            "rainfall":  100.12
                                        },
                                "max":  {
                                            "N":  40,
                                            "P":  145,
                                            "K":  205,
                                            "temperature":  24,
                                            "humidity":  94.92,
                                            "ph":  6.5,
                                            "rainfall":  124.98
                                        }
                            },
                  "banana":  {
                                 "count":  100,
                                 "trainCount":  80,
                                 "mean":  {
                                              "N":  99.7375,
                                              "P":  81.4875,
                                              "K":  50.2,
                                              "temperature":  27.1691,
                                              "humidity":  80.4725,
                                              "ph":  5.9957,
                                              "rainfall":  103.5902
                                          },
                                 "variance":  {
                                                  "N":  112.0696,
                                                  "P":  61.7508,
                                                  "K":  12.161,
                                                  "temperature":  1.9069,
                                                  "humidity":  8.0054,
                                                  "ph":  0.0694,
                                                  "rainfall":  89.458
                                              },
                                 "min":  {
                                             "N":  80,
                                             "P":  70,
                                             "K":  45,
                                             "temperature":  25.01,
                                             "humidity":  75.03,
                                             "ph":  5.51,
                                             "rainfall":  90.11
                                         },
                                 "max":  {
                                             "N":  120,
                                             "P":  95,
                                             "K":  55,
                                             "temperature":  29.91,
                                             "humidity":  84.98,
                                             "ph":  6.49,
                                             "rainfall":  119.85
                                         }
                             },
                  "blackgram":  {
                                    "count":  100,
                                    "trainCount":  80,
                                    "mean":  {
                                                 "N":  40.475,
                                                 "P":  68.3625,
                                                 "K":  19.1875,
                                                 "temperature":  30.0552,
                                                 "humidity":  65.0117,
                                                 "ph":  7.1597,
                                                 "rainfall":  67.6439
                                             },
                                    "variance":  {
                                                     "N":  155.1754,
                                                     "P":  48.9071,
                                                     "K":  9.0533,
                                                     "temperature":  7.4047,
                                                     "humidity":  8.3647,
                                                     "ph":  0.1422,
                                                     "rainfall":  15.0054
                                                 },
                                    "min":  {
                                                "N":  20,
                                                "P":  55,
                                                "K":  15,
                                                "temperature":  25.1,
                                                "humidity":  60.07,
                                                "ph":  6.5,
                                                "rainfall":  60.42
                                            },
                                    "max":  {
                                                "N":  60,
                                                "P":  80,
                                                "K":  25,
                                                "temperature":  34.95,
                                                "humidity":  69.96,
                                                "ph":  7.78,
                                                "rainfall":  74.92
                                            }
                                },
                  "chickpea":  {
                                   "count":  100,
                                   "trainCount":  80,
                                   "mean":  {
                                                "N":  40.4625,
                                                "P":  67.775,
                                                "K":  80.15,
                                                "temperature":  18.9376,
                                                "humidity":  16.956,
                                                "ph":  7.357,
                                                "rainfall":  79.6527
                                            },
                                   "variance":  {
                                                    "N":  144.0746,
                                                    "P":  57.7254,
                                                    "K":  11.1285,
                                                    "temperature":  1.3626,
                                                    "humidity":  2.9488,
                                                    "ph":  0.6586,
                                                    "rainfall":  61.6346
                                                },
                                   "min":  {
                                               "N":  20,
                                               "P":  55,
                                               "K":  75,
                                               "temperature":  17.02,
                                               "humidity":  14.26,
                                               "ph":  5.99,
                                               "rainfall":  65.11
                                           },
                                   "max":  {
                                               "N":  60,
                                               "P":  80,
                                               "K":  85,
                                               "temperature":  21,
                                               "humidity":  19.97,
                                               "ph":  8.87,
                                               "rainfall":  94.78
                                           }
                               },
                  "coconut":  {
                                  "count":  100,
                                  "trainCount":  80,
                                  "mean":  {
                                               "N":  21.9375,
                                               "P":  17.1375,
                                               "K":  30.4625,
                                               "temperature":  27.3808,
                                               "humidity":  94.6787,
                                               "ph":  5.9799,
                                               "rainfall":  172.5941
                                           },
                                  "variance":  {
                                                   "N":  136.3846,
                                                   "P":  69.9196,
                                                   "K":  8.9746,
                                                   "temperature":  1.9168,
                                                   "humidity":  6.2282,
                                                   "ph":  0.0812,
                                                   "rainfall":  870.3181
                                               },
                                  "min":  {
                                              "N":  0,
                                              "P":  5,
                                              "K":  25,
                                              "temperature":  25.01,
                                              "humidity":  90.02,
                                              "ph":  5.5,
                                              "rainfall":  131.09
                                          },
                                  "max":  {
                                              "N":  40,
                                              "P":  30,
                                              "K":  35,
                                              "temperature":  29.87,
                                              "humidity":  99.98,
                                              "ph":  6.47,
                                              "rainfall":  225.63
                                          }
                              },
                  "coffee":  {
                                 "count":  100,
                                 "trainCount":  80,
                                 "mean":  {
                                              "N":  101.375,
                                              "P":  28.5125,
                                              "K":  29.9,
                                              "temperature":  25.6216,
                                              "humidity":  58.8706,
                                              "ph":  6.8117,
                                              "rainfall":  156.9517
                                          },
                                 "variance":  {
                                                  "N":  155.2104,
                                                  "P":  52.7508,
                                                  "K":  10.191,
                                                  "temperature":  2.2244,
                                                  "humidity":  34.3634,
                                                  "ph":  0.1687,
                                                  "rainfall":  639.7303
                                              },
                                 "min":  {
                                             "N":  80,
                                             "P":  15,
                                             "K":  25,
                                             "temperature":  23.06,
                                             "humidity":  50.05,
                                             "ph":  6.02,
                                             "rainfall":  115.16
                                         },
                                 "max":  {
                                             "N":  120,
                                             "P":  40,
                                             "K":  35,
                                             "temperature":  27.92,
                                             "humidity":  69.95,
                                             "ph":  7.49,
                                             "rainfall":  199.47
                                         }
                             },
                  "cotton":  {
                                 "count":  100,
                                 "trainCount":  80,
                                 "mean":  {
                                              "N":  117.6375,
                                              "P":  46.225,
                                              "K":  19.6625,
                                              "temperature":  23.9878,
                                              "humidity":  79.6476,
                                              "ph":  6.8929,
                                              "rainfall":  80.7655
                                          },
                                 "variance":  {
                                                  "N":  143.4821,
                                                  "P":  53.3754,
                                                  "K":  9.3996,
                                                  "temperature":  1.2704,
                                                  "humidity":  9.2085,
                                                  "ph":  0.3808,
                                                  "rainfall":  114.6515
                                              },
                                 "min":  {
                                             "N":  100,
                                             "P":  35,
                                             "K":  15,
                                             "temperature":  22,
                                             "humidity":  75.01,
                                             "ph":  5.8,
                                             "rainfall":  60.65
                                         },
                                 "max":  {
                                             "N":  140,
                                             "P":  60,
                                             "K":  25,
                                             "temperature":  25.99,
                                             "humidity":  84.88,
                                             "ph":  7.99,
                                             "rainfall":  99.93
                                         }
                             },
                  "grapes":  {
                                 "count":  100,
                                 "trainCount":  80,
                                 "mean":  {
                                              "N":  23.175,
                                              "P":  132.3125,
                                              "K":  200.05,
                                              "temperature":  23.9498,
                                              "humidity":  81.9202,
                                              "ph":  6.0005,
                                              "rainfall":  69.8464
                                          },
                                 "variance":  {
                                                  "N":  169.4704,
                                                  "P":  55.4408,
                                                  "K":  10.3985,
                                                  "temperature":  83.5806,
                                                  "humidity":  1.348,
                                                  "ph":  0.0828,
                                                  "rainfall":  7.8641
                                              },
                                 "min":  {
                                             "N":  0,
                                             "P":  120,
                                             "K":  195,
                                             "temperature":  8.83,
                                             "humidity":  80.02,
                                             "ph":  5.51,
                                             "rainfall":  65.01
                                         },
                                 "max":  {
                                             "N":  40,
                                             "P":  145,
                                             "K":  205,
                                             "temperature":  41.95,
                                             "humidity":  83.98,
                                             "ph":  6.5,
                                             "rainfall":  74.92
                                         }
                             },
                  "jute":  {
                               "count":  100,
                               "trainCount":  80,
                               "mean":  {
                                            "N":  77.8375,
                                            "P":  47.4,
                                            "K":  39.8625,
                                            "temperature":  24.9163,
                                            "humidity":  79.9086,
                                            "ph":  6.729,
                                            "rainfall":  175.1524
                                        },
                               "variance":  {
                                                "N":  114.2371,
                                                "P":  51.266,
                                                "K":  10.7446,
                                                "temperature":  1.4172,
                                                "humidity":  30.2286,
                                                "ph":  0.2039,
                                                "rainfall":  238.4
                                            },
                               "min":  {
                                           "N":  60,
                                           "P":  35,
                                           "K":  35,
                                           "temperature":  23.09,
                                           "humidity":  70.88,
                                           "ph":  6,
                                           "rainfall":  150.24
                                       },
                               "max":  {
                                           "N":  100,
                                           "P":  60,
                                           "K":  45,
                                           "temperature":  26.99,
                                           "humidity":  89.89,
                                           "ph":  7.49,
                                           "rainfall":  199.84
                                       }
                           },
                  "kidneybeans":  {
                                      "count":  100,
                                      "trainCount":  80,
                                      "mean":  {
                                                   "N":  22.2125,
                                                   "P":  67.85,
                                                   "K":  19.8375,
                                                   "temperature":  20.2138,
                                                   "humidity":  21.6256,
                                                   "ph":  5.7474,
                                                   "rainfall":  106.211
                                               },
                                      "variance":  {
                                                       "N":  112.9933,
                                                       "P":  55.5035,
                                                       "K":  10.2121,
                                                       "temperature":  6.6815,
                                                       "humidity":  4.5737,
                                                       "ph":  0.0222,
                                                       "rainfall":  738.5613
                                                   },
                                      "min":  {
                                                  "N":  0,
                                                  "P":  55,
                                                  "K":  15,
                                                  "temperature":  15.33,
                                                  "humidity":  18.09,
                                                  "ph":  5.5,
                                                  "rainfall":  60.28
                                              },
                                      "max":  {
                                                  "N":  40,
                                                  "P":  80,
                                                  "K":  25,
                                                  "temperature":  24.92,
                                                  "humidity":  24.97,
                                                  "ph":  6,
                                                  "rainfall":  149.74
                                              }
                                  },
                  "lentil":  {
                                 "count":  100,
                                 "trainCount":  80,
                                 "mean":  {
                                              "N":  18.3125,
                                              "P":  68.3625,
                                              "K":  19.65,
                                              "temperature":  24.3191,
                                              "humidity":  64.7621,
                                              "ph":  6.9169,
                                              "rainfall":  46.1032
                                          },
                                 "variance":  {
                                                  "N":  141.0158,
                                                  "P":  54.0571,
                                                  "K":  7.9285,
                                                  "temperature":  11.7051,
                                                  "humidity":  8.6618,
                                                  "ph":  0.2922,
                                                  "rainfall":  30.4355
                                              },
                                 "min":  {
                                             "N":  0,
                                             "P":  55,
                                             "K":  15,
                                             "temperature":  18.06,
                                             "humidity":  60.09,
                                             "ph":  5.92,
                                             "rainfall":  35.03
                                         },
                                 "max":  {
                                             "N":  40,
                                             "P":  80,
                                             "K":  25,
                                             "temperature":  29.94,
                                             "humidity":  69.92,
                                             "ph":  7.84,
                                             "rainfall":  54.94
                                         }
                             },
                  "maize":  {
                                "count":  100,
                                "trainCount":  80,
                                "mean":  {
                                             "N":  78.025,
                                             "P":  47.925,
                                             "K":  19.7375,
                                             "temperature":  22.3025,
                                             "humidity":  65.0162,
                                             "ph":  6.2329,
                                             "rainfall":  84.4167
                                         },
                                "variance":  {
                                                 "N":  132.0004,
                                                 "P":  62.1954,
                                                 "K":  8.9196,
                                                 "temperature":  6.8485,
                                                 "humidity":  30.3354,
                                                 "ph":  0.1617,
                                                 "rainfall":  241.1753
                                             },
                                "min":  {
                                            "N":  60,
                                            "P":  35,
                                            "K":  15,
                                            "temperature":  18.04,
                                            "humidity":  55.28,
                                            "ph":  5.51,
                                            "rainfall":  60.65
                                        },
                                "max":  {
                                            "N":  100,
                                            "P":  60,
                                            "K":  25,
                                            "temperature":  26.55,
                                            "humidity":  74.83,
                                            "ph":  7,
                                            "rainfall":  109.75
                                        }
                            },
                  "mango":  {
                                "count":  100,
                                "trainCount":  80,
                                "mean":  {
                                             "N":  19.6625,
                                             "P":  27.9125,
                                             "K":  30.1,
                                             "temperature":  31.151,
                                             "humidity":  50.0986,
                                             "ph":  5.741,
                                             "rainfall":  94.4895
                                         },
                                "variance":  {
                                                 "N":  135.3246,
                                                 "P":  58.5808,
                                                 "K":  9.066,
                                                 "temperature":  6.5534,
                                                 "humidity":  7.5881,
                                                 "ph":  0.4623,
                                                 "rainfall":  11.1649
                                             },
                                "min":  {
                                            "N":  0,
                                            "P":  15,
                                            "K":  25,
                                            "temperature":  27,
                                            "humidity":  45.02,
                                            "ph":  4.51,
                                            "rainfall":  89.29
                                        },
                                "max":  {
                                            "N":  40,
                                            "P":  40,
                                            "K":  35,
                                            "temperature":  35.99,
                                            "humidity":  54.96,
                                            "ph":  6.97,
                                            "rainfall":  100.81
                                        }
                            },
                  "mothbeans":  {
                                    "count":  100,
                                    "trainCount":  80,
                                    "mean":  {
                                                 "N":  20.1375,
                                                 "P":  47.6625,
                                                 "K":  20.3125,
                                                 "temperature":  27.9009,
                                                 "humidity":  53.3386,
                                                 "ph":  6.777,
                                                 "rainfall":  51.2572
                                             },
                                    "variance":  {
                                                     "N":  125.2446,
                                                     "P":  60.3996,
                                                     "K":  8.7158,
                                                     "temperature":  4.9518,
                                                     "humidity":  50.6234,
                                                     "ph":  3.5145,
                                                     "rainfall":  178.293
                                                 },
                                    "min":  {
                                                "N":  0,
                                                "P":  35,
                                                "K":  15,
                                                "temperature":  24.02,
                                                "humidity":  40.01,
                                                "ph":  3.5,
                                                "rainfall":  30.92
                                            },
                                    "max":  {
                                                "N":  40,
                                                "P":  60,
                                                "K":  25,
                                                "temperature":  32,
                                                "humidity":  64.96,
                                                "ph":  9.94,
                                                "rainfall":  74.44
                                            }
                                },
                  "mungbean":  {
                                   "count":  100,
                                   "trainCount":  80,
                                   "mean":  {
                                                "N":  21.1625,
                                                "P":  47.2375,
                                                "K":  19.9125,
                                                "temperature":  28.4472,
                                                "humidity":  85.5446,
                                                "ph":  6.7356,
                                                "rainfall":  48.6937
                                            },
                                   "variance":  {
                                                    "N":  142.2871,
                                                    "P":  56.5321,
                                                    "K":  10.2308,
                                                    "temperature":  0.723,
                                                    "humidity":  8.0332,
                                                    "ph":  0.0786,
                                                    "rainfall":  47.1763
                                                },
                                   "min":  {
                                               "N":  0,
                                               "P":  35,
                                               "K":  15,
                                               "temperature":  27.01,
                                               "humidity":  80.03,
                                               "ph":  6.22,
                                               "rainfall":  36.12
                                           },
                                   "max":  {
                                               "N":  40,
                                               "P":  60,
                                               "K":  25,
                                               "temperature":  29.91,
                                               "humidity":  90,
                                               "ph":  7.2,
                                               "rainfall":  59.87
                                           }
                               },
                  "muskmelon":  {
                                    "count":  100,
                                    "trainCount":  80,
                                    "mean":  {
                                                 "N":  99.9125,
                                                 "P":  17.125,
                                                 "K":  50.35,
                                                 "temperature":  28.7557,
                                                 "humidity":  92.3884,
                                                 "ph":  6.3606,
                                                 "rainfall":  24.7166
                                             },
                                    "variance":  {
                                                     "N":  159.2808,
                                                     "P":  51.4354,
                                                     "K":  10.6785,
                                                     "temperature":  0.681,
                                                     "humidity":  2.3345,
                                                     "ph":  0.0538,
                                                     "rainfall":  7.4979
                                                 },
                                    "min":  {
                                                "N":  80,
                                                "P":  5,
                                                "K":  45,
                                                "temperature":  27.02,
                                                "humidity":  90.02,
                                                "ph":  6,
                                                "rainfall":  20.21
                                            },
                                    "max":  {
                                                "N":  120,
                                                "P":  30,
                                                "K":  55,
                                                "temperature":  29.94,
                                                "humidity":  94.96,
                                                "ph":  6.78,
                                                "rainfall":  29.87
                                            }
                                },
                  "orange":  {
                                 "count":  100,
                                 "trainCount":  80,
                                 "mean":  {
                                              "N":  19.175,
                                              "P":  16.75,
                                              "K":  10.175,
                                              "temperature":  22.6459,
                                              "humidity":  92.1271,
                                              "ph":  6.9433,
                                              "rainfall":  110.2787
                                          },
                                 "variance":  {
                                                  "N":  139.7704,
                                                  "P":  62.3385,
                                                  "K":  9.4204,
                                                  "temperature":  51.1962,
                                                  "humidity":  1.9784,
                                                  "ph":  0.3277,
                                                  "rainfall":  31.7932
                                              },
                                 "min":  {
                                             "N":  0,
                                             "P":  5,
                                             "K":  5,
                                             "temperature":  10.01,
                                             "humidity":  90.01,
                                             "ph":  6.01,
                                             "rainfall":  100.17
                                         },
                                 "max":  {
                                             "N":  40,
                                             "P":  30,
                                             "K":  15,
                                             "temperature":  34.91,
                                             "humidity":  94.96,
                                             "ph":  8,
                                             "rainfall":  119.69
                                         }
                             },
                  "papaya":  {
                                 "count":  100,
                                 "trainCount":  80,
                                 "mean":  {
                                              "N":  49.1,
                                              "P":  58.8875,
                                              "K":  50.0375,
                                              "temperature":  33.8748,
                                              "humidity":  92.365,
                                              "ph":  6.732,
                                              "rainfall":  142.0975
                                          },
                                 "variance":  {
                                                  "N":  134.766,
                                                  "P":  49.0758,
                                                  "K":  9.3371,
                                                  "temperature":  37.9062,
                                                  "humidity":  1.995,
                                                  "ph":  0.0211,
                                                  "rainfall":  4309.2429
                                              },
                                 "min":  {
                                             "N":  31,
                                             "P":  46,
                                             "K":  45,
                                             "temperature":  23.01,
                                             "humidity":  90.04,
                                             "ph":  6.5,
                                             "rainfall":  40.35
                                         },
                                 "max":  {
                                             "N":  70,
                                             "P":  70,
                                             "K":  55,
                                             "temperature":  43.68,
                                             "humidity":  94.94,
                                             "ph":  6.99,
                                             "rainfall":  248.86
                                         }
                             },
                  "pigeonpeas":  {
                                     "count":  100,
                                     "trainCount":  80,
                                     "mean":  {
                                                  "N":  20.4125,
                                                  "P":  68.1125,
                                                  "K":  20.25,
                                                  "temperature":  27.7357,
                                                  "humidity":  48.876,
                                                  "ph":  5.8598,
                                                  "rainfall":  151.2771
                                              },
                                     "variance":  {
                                                      "N":  141.1433,
                                                      "P":  53.1008,
                                                      "K":  7.7385,
                                                      "temperature":  30.942,
                                                      "humidity":  122.3626,
                                                      "ph":  0.6611,
                                                      "rainfall":  1132.6705
                                                  },
                                     "min":  {
                                                 "N":  0,
                                                 "P":  55,
                                                 "K":  15,
                                                 "temperature":  18.32,
                                                 "humidity":  30.4,
                                                 "ph":  4.55,
                                                 "rainfall":  90.05
                                             },
                                     "max":  {
                                                 "N":  40,
                                                 "P":  80,
                                                 "K":  25,
                                                 "temperature":  36.98,
                                                 "humidity":  69.69,
                                                 "ph":  7.45,
                                                 "rainfall":  198.83
                                             }
                                 },
                  "pomegranate":  {
                                      "count":  100,
                                      "trainCount":  80,
                                      "mean":  {
                                                   "N":  18.9125,
                                                   "P":  18.75,
                                                   "K":  40.45,
                                                   "temperature":  21.7886,
                                                   "humidity":  90.3177,
                                                   "ph":  6.4218,
                                                   "rainfall":  107.6632
                                               },
                                      "variance":  {
                                                       "N":  153.1058,
                                                       "P":  55.1135,
                                                       "K":  8.6985,
                                                       "temperature":  4.8197,
                                                       "humidity":  7.6434,
                                                       "ph":  0.2485,
                                                       "rainfall":  8.1896
                                                   },
                                      "min":  {
                                                  "N":  0,
                                                  "P":  5,
                                                  "K":  35,
                                                  "temperature":  18.07,
                                                  "humidity":  85.13,
                                                  "ph":  5.56,
                                                  "rainfall":  102.52
                                              },
                                      "max":  {
                                                  "N":  40,
                                                  "P":  30,
                                                  "K":  45,
                                                  "temperature":  24.96,
                                                  "humidity":  95,
                                                  "ph":  7.2,
                                                  "rainfall":  112.48
                                              }
                                  },
                  "rice":  {
                               "count":  100,
                               "trainCount":  80,
                               "mean":  {
                                            "N":  79.4375,
                                            "P":  47.1125,
                                            "K":  40.05,
                                            "temperature":  23.7136,
                                            "humidity":  82.2338,
                                            "ph":  6.4213,
                                            "rainfall":  234.3759
                                        },
                               "variance":  {
                                                "N":  139.7971,
                                                "P":  65.7008,
                                                "K":  8.1485,
                                                "temperature":  4.1814,
                                                "humidity":  1.9458,
                                                "ph":  0.5903,
                                                "rainfall":  1217.6714
                                            },
                               "min":  {
                                           "N":  60,
                                           "P":  35,
                                           "K":  35,
                                           "temperature":  20.05,
                                           "humidity":  80.12,
                                           "ph":  5.01,
                                           "rainfall":  182.56
                                       },
                               "max":  {
                                           "N":  99,
                                           "P":  60,
                                           "K":  45,
                                           "temperature":  26.93,
                                           "humidity":  84.97,
                                           "ph":  7.87,
                                           "rainfall":  298.56
                                       }
                           },
                  "watermelon":  {
                                     "count":  100,
                                     "trainCount":  80,
                                     "mean":  {
                                                  "N":  99.3,
                                                  "P":  16.5375,
                                                  "K":  50.4,
                                                  "temperature":  25.6192,
                                                  "humidity":  85.2428,
                                                  "ph":  6.513,
                                                  "rainfall":  51.4818
                                              },
                                     "variance":  {
                                                      "N":  149.586,
                                                      "P":  55.7996,
                                                      "K":  10.791,
                                                      "temperature":  0.6996,
                                                      "humidity":  7.9992,
                                                      "ph":  0.0671,
                                                      "rainfall":  32.3318
                                                  },
                                     "min":  {
                                                 "N":  80,
                                                 "P":  5,
                                                 "K":  45,
                                                 "temperature":  24.04,
                                                 "humidity":  80.03,
                                                 "ph":  6,
                                                 "rainfall":  40.13
                                             },
                                     "max":  {
                                                 "N":  120,
                                                 "P":  30,
                                                 "K":  55,
                                                 "temperature":  26.99,
                                                 "humidity":  89.98,
                                                 "ph":  6.96,
                                                 "rainfall":  59.76
                                             }
                                 }
              }
};
